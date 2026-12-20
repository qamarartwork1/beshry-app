-- =====================================================================
-- بشري ماركت — رقم الشكاوي (2026-12-20)
-- إضافة فقط: عمود settings.complaints_phone + إرجاعه من الدالتين.
-- مفيش أي لمس لـ shop_name / shop_phone / shop_email ولا لأي طلب أو طيار.
-- آمن للتشغيل المتكرر (idempotent).
-- =====================================================================

-- [١] العمود: قيمته الافتراضية رقم الشكاوي الرسمي (محمد الطيار)
alter table settings add column if not exists complaints_phone text not null default '01220668043';

-- [٢] supervisor_state: نفس النسخة الحالية + complaints_phone (بيانات محل عامة، زي shop_phone)
create or replace function supervisor_state()
returns json language sql security definer set search_path = public, extensions as $$
  /* بيانات عامة للعميل بس: مفيش اسم ولا تليفون مشرف هنا.
     اسم المشرف بييجي من supervisor_login (بجلسة) مش من الدالة المفتوحة دي. */
  select json_build_object('has_code', supervisor_code is not null,
                           'shop_name', shop_name, 'shop_phone', shop_phone,
                           'complaints_phone', complaints_phone,
                           'slogan', slogan,
                           'free_delivery', free_delivery,
                           'free_delivery_until', free_delivery_until,
                           'free_delivery_note', free_delivery_note)
  from settings where id = 1;
$$;

-- [٣] supervisor_save_settings: نفس النسخة الحالية + سطر complaints_phone
create or replace function supervisor_save_settings(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  update settings set
    shop_name = coalesce(p->>'shop_name', shop_name),
    shop_phone = coalesce(p->>'shop_phone', shop_phone),
    shop_email = coalesce(p->>'shop_email', shop_email),
    complaints_phone = coalesce(p->>'complaints_phone', complaints_phone),
    slogan = coalesce(p->>'slogan', slogan),
    supervisor_name = coalesce(p->>'supervisor_name', supervisor_name),
    supervisor_phone = coalesce(p->>'supervisor_phone', supervisor_phone),
    free_delivery = coalesce((p->>'free_delivery')::boolean, free_delivery),
    free_delivery_until = coalesce((p->>'free_delivery_until')::date, free_delivery_until),
    free_delivery_note = coalesce(p->>'free_delivery_note', free_delivery_note),
    updated_at = now()
  where id = 1;
  return json_build_object('ok', true);
end $$;

grant execute on function supervisor_state() to anon, authenticated;
grant execute on function supervisor_save_settings(text, jsonb) to anon, authenticated;
