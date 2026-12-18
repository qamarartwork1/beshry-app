-- ==========================================================
-- بشري ماركت — إضافة صغيرة تُنفَّذ بعد schema.sql
-- (١) المشرف يشوف كل الأصناف، حتى الموقوفة، عشان يقدر يرجّعها.
-- (٢) المشرف يغيّر كوده وهو داخل بجلسة صحيحة، من غير ما يكتب القديم.
-- نفّذها مرة واحدة من SQL Editor. آمنة للتشغيل المتكرر.
-- ==========================================================

create or replace function supervisor_products(p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(json_build_object(
      'id', id, 'name', name, 'price', price, 'unit', unit, 'cat', cat,
      'sub', sub, 'sort', sort, 'active', active) order by sort)
    from products
  ), '[]'::json);
end $$;
grant execute on function supervisor_products(text) to anon, authenticated;

create or replace function supervisor_change_code(p_token text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions; prob text;
begin
  s := _sess(p_token, 'supervisor');      -- الجلسة هي الإذن هنا
  perform _throttle('code-set');
  prob := _code_problem(p_new);
  if prob is not null then
    perform _attempt('code-set', false);
    raise exception '%', prob using errcode = '22023';
  end if;
  update settings
     set supervisor_code = crypt(p_new, gen_salt('bf')),
         supervisor_recovery = crypt(upper(p_recovery_new), gen_salt('bf')),
         updated_at = now()
   where id = 1;
  perform _attempt('code-set', true);
  delete from sessions;                   -- كل الجلسات القديمة بتبطل
  return json_build_object('ok', true);
end $$;
grant execute on function supervisor_change_code(text, text, text) to anon, authenticated;

revoke all on function supervisor_products(text) from public;
revoke all on function supervisor_change_code(text, text, text) from public;
grant execute on function supervisor_products(text) to anon, authenticated;
grant execute on function supervisor_change_code(text, text, text) to anon, authenticated;
