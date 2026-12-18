-- 2026-12-18 — قفل المحاولات: المحاولة الفاشلة لازم تثبت
-- المشكلة: كل دالة كانت بتسجل المحاولة بـ private._attempt(..., false) وبعدها
-- تعمل raise exception. الـraise بيلغي المعاملة، فالسطر المسجل بيترجع معاه،
-- وعداد القفل بيفضل صفر — يعني المحاولات الغلط مش بتتحسب أصلًا.
-- الحل: الدالة ترجّع {"error":"..."} بترجع عادي (HTTP 200)، والتطبيق هو اللي يعرض الرسالة.
-- النتيجة: بعد 5 محاولات غلط من نفس الجهاز، السادسة ترمي 42900 (too-many-attempts).
-- ده بيغطي: supervisor_login, driver_login, supervisor_set_code, supervisor_reset_by_recovery, supervisor_change_code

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
      return json_build_object('error', 'wrong-code');   -- رجوع عادي مش raise: الـraise بيلغي تسجيل المحاولة
    end if;
  end if;

  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', prob);
  end if;

  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;

  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE — وكل الجلسات القديمة بتبطل مع تغيير الكود
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_reset_by_recovery(p_recovery text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; prob text;
begin
  perform private._throttle('code-set', null);
  select * into st from settings where id = 1;
  if st.supervisor_recovery is null or st.supervisor_recovery <> extensions.crypt(upper(p_recovery), st.supervisor_recovery) then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', 'wrong-recovery');
  end if;
  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', prob);
  end if;
  update settings set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
                      supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
                      updated_at = now()
  where id = 1;
  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_login(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings;
begin
  perform private._throttle('supervisor', null);
  select * into st from settings where id = 1;
  if st.supervisor_code is null or st.supervisor_code <> extensions.crypt(p_code, st.supervisor_code) then
    perform private._attempt('supervisor', false, null);
    return json_build_object('error', 'wrong-code');   -- لازم رجوع عادي عشان المحاولة تثبت
  end if;
  perform private._attempt('supervisor', true, null);
  return json_build_object('token', private._new_session('supervisor', null),
                           'name', st.supervisor_name, 'shop_name', st.shop_name);
end $$;

create or replace function driver_login(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d drivers;
begin
  perform private._throttle('driver', null);
  select * into d from drivers
   where active and code_hash is not null and code_hash = extensions.crypt(p_code, code_hash) limit 1;
  if not found then
    perform private._attempt('driver', false, null);
    return json_build_object('error', 'wrong-code');   -- رجوع عادي مش raise
  end if;
  perform private._attempt('driver', true, null);
  update drivers set last_login_at = now() where id = d.id;
  return json_build_object('token', private._new_session('driver', d.id),
                           'id', d.id, 'name', d.name, 'must_change', d.must_change);
end $$;

create or replace function supervisor_change_code(p_token text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; prob text;
begin
  s := private._sess(p_token, 'supervisor');      -- الجلسة هي الإذن هنا
  perform private._throttle('code-set', null);
  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', prob);
  end if;
  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;
  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE — كل الجلسات القديمة بتبطل
  return json_build_object('ok', true);
end $$;
