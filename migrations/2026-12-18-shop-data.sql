-- ============================================================
-- بشري ماركت — بيانات المحل + أول طيار
-- ينفّذ مرة واحدة في Supabase → SQL Editor. آمن لو اتنفّذ أكتر من مرة.
--
-- 1) عمود shop_email على settings + دالتين محدّثتين (state وsave_settings)
-- 2) تليفون المحل والإيميل واسم المشرف
-- 3) أول طيار: ahmed disko — من غير كود (الكود بيتحدد من لوحة المشرف)
-- ============================================================

alter table settings add column if not exists shop_email text not null default '';

create or replace function supervisor_state()
returns json language sql security definer set search_path = public, extensions as $$
  /* بيانات عامة للعميل بس: مفيش اسم ولا تليفون مشرف هنا.
     اسم المشرف بييجي من supervisor_login (بجلسة) مش من الدالة المفتوحة دي. */
  select json_build_object('has_code', supervisor_code is not null,
                           'shop_name', shop_name, 'shop_phone', shop_phone, 'shop_email', shop_email,
                           'free_delivery', free_delivery,
                           'free_delivery_until', free_delivery_until,
                           'free_delivery_note', free_delivery_note)
  from settings where id = 1;
$$;

-- أول مرة: مفيش كود. بعد كده لازم الكود القديم (لو موجود).
create or replace function supervisor_set_code(p_new text, p_recovery text, p_old text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; prob text;
begin
  perform private._throttle('code-set', null);
  select * into st from settings where id = 1;

  -- لو فيه كود متعيّن، لازم الكود القديم يتبعت ويطابق. مش شرط على وجوده وبس.
  if st.supervisor_code is not null then
    if p_old is null or st.supervisor_code <> extensions.crypt(p_old, st.supervisor_code) then
      perform private._attempt('code-set', false, null);
      raise exception 'wrong-code' using errcode = '28000';
    end if;
  end if;

  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    raise exception '%', prob using errcode = '22023';
  end if;

  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;

  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE                       -- كل الجلسات القديمة بتبطل مع تغيير الكود
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_save_settings(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  update settings set
    shop_name = coalesce(p->>'shop_name', shop_name),
    shop_phone = coalesce(p->>'shop_phone', shop_phone),
    shop_email = coalesce(p->>'shop_email', shop_email),
    supervisor_name = coalesce(p->>'supervisor_name', supervisor_name),
    supervisor_phone = coalesce(p->>'supervisor_phone', supervisor_phone),
    free_delivery = coalesce((p->>'free_delivery')::boolean, free_delivery),
    free_delivery_until = coalesce((p->>'free_delivery_until')::date, free_delivery_until),
    free_delivery_note = coalesce(p->>'free_delivery_note', free_delivery_note),
    updated_at = now()
  where id = 1;
  return json_build_object('ok', true);
end $$;

-- ---------- بيانات المحل ----------
update settings
   set shop_phone = '01157927329',
       shop_email = 'qamarartwork@gmail.com',
       supervisor_name = 'qamarartwork',
       updated_at = now()
 where id = 1;

-- ---------- أول طيار ----------
-- code_hash فاضي: الطيار مش هيقدر يدخل غير لما المشرف يديله كود مؤقت من اللوحة.
insert into drivers (name, phone, code_hash, must_change, active)
select 'ahmed disko', '01101906143', null, true, true
where not exists (select 1 from drivers where phone = '01101906143');

-- لو الطيار موجود بالفعل، نظبط اسمه وتليفونه
update drivers set name = 'ahmed disko', phone = '01101906143', active = true
 where phone = '01101906143';



grant execute on function supervisor_state() to anon, authenticated;
grant execute on function supervisor_save_settings(text, jsonb) to anon, authenticated;
