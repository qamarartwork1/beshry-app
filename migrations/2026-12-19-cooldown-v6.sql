-- =====================================================================
-- بشري ماركت — migration v6: إصلاح نموذج التهدئة (2026-12-19)
-- آمن للتشغيل المتكرر (idempotent). مفيش تغيير في بيانات المحل.
--
-- المشكلة اللي بيتصلحها: التهدئة كانت بتتفحص قبل التحقق من الكود،
-- وكان فيه صف تهدئة عام key='*' بيتجدد بمحاولة واحدة في الدقيقة.
-- يعني أي حد يقدر يقفل المحل نهائيًا: صاحب المحل مايدخلش حتى بكوده الصح،
-- وكود الاسترجاع كمان بيتقفل. ده أسوأ من التخمين — قفل دائم.
--
-- التغييرات (دي بس):
--  [١] التحقق من الكود الأول، والتهدئة بعده. الكود الصح بيدخل دايمًا.
--  [٢] التهدئة بتمنع المحاولات الغلط بس.
--  [٣] مفيش تهدئة عامة key='*' للدخول خالص. الصفوف القديمة بتتمسح.
--  [٤] scope code-set (كود الاسترجاع) مالوش تهدئة عامة إطلاقًا.
--  [٥] التهدئة متزايدة: ٥ غلط من مصدر → ٦٠ ثانية.
--      ٢٥ فشل على مستوى القاعدة في ١٥ دقيقة → تهدئة المصدر ٥ دقايق.
--  [٦] الحساب: ١٠٠٠٠ احتمال ÷ (٥ محاولات كل ٥ دقايق ≈ ١٤٤٠/يوم) ≈ ٧ أيام.
--  [٧] مفيش تغيير في طول الكود (٤ أرقام زي ما هو).
-- =====================================================================


-- =====================================================================
-- [١] مساعدات جديدة: فحص تهدئة نشِطة، وتسجيل تهدئة متزايدة
-- =====================================================================

/* فيه تهدئة شغالة على المصدر ده؟ (بس على المصدر — مفيش '*') */
create or replace function private._cool_active(p_scope text, p_src text)
returns boolean language plpgsql security definer
set search_path = public, extensions as $$
declare u timestamptz;
begin
  select max(until) into u from login_cooldown
   where scope = p_scope and key = coalesce(p_src, 'unknown') and until > now();
  return u is not null;
end $$;

/* بعد محاولة غلط: سجّل تهدئة متزايدة على المصدر بس.
   p_max_all بيعدّ الفشل على مستوى القاعدة كلها في نفس النوع:
   لو عدّى الحد، التهدئة للمصدر بتبقى p_secs_hard بدل p_secs.
   مفيش أي كتابة على key='*' — عشان مايقفلش المحل. */
create or replace function private._cool_hit(p_scope text, p_src text,
                                             p_max_src int, p_max_all int,
                                             p_window interval,
                                             p_secs int, p_secs_hard int)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare n int; g int; v_secs int := p_secs; v_key text := coalesce(p_src, 'unknown');
begin
  select count(*) into n from login_attempts
   where scope = p_scope and src = v_key and ok = false and at > now() - p_window;

  select count(*) into g from login_attempts
   where scope = p_scope and ok = false and at > now() - p_window;

  if g >= p_max_all then
    v_secs := p_secs_hard;
  end if;

  if n >= p_max_src or g >= p_max_all then
    insert into login_cooldown (scope, key, until)
    values (p_scope, v_key, now() + make_interval(secs => v_secs))
    on conflict (scope, key) do update
      set until = greatest(login_cooldown.until, excluded.until);
  end if;
end $$;

revoke all on function private._cool_active(text, text) from public, anon, authenticated;
revoke all on function private._cool_hit(text, text, int, int, interval, int, int) from public, anon, authenticated;

/* التهدئة العامة القديمة على الدخول وتغيير الكود بتتمسح، عشان الإصلاح
   يبقى ساري فورًا مش بعد ما الصف القديم ينتهي. (تهدئة التتبع مش بتتلمس.) */
delete from login_cooldown where scope in ('supervisor', 'driver', 'code-set');


-- =====================================================================
-- [٢] supervisor_login: التحقق الأول، والتهدئة بعده
--     الكود الصح بيدخل دايمًا — حتى لو فيه تهدئة شغالة على المصدر.
-- =====================================================================
create or replace function supervisor_login(p_code text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare st settings; v_src text := private._src();
begin
  select * into st from settings where id = 1;

  /* [التحقق] الأول — قبل أي تهدئة */
  if st.supervisor_code is not null
     and st.supervisor_code = extensions.crypt(p_code, st.supervisor_code) then
    delete from login_attempts where scope = 'supervisor' and ok = false;
    delete from login_cooldown where scope = 'supervisor' and key = v_src;
    return json_build_object('token', private._new_session('supervisor', null),
                             'name', st.supervisor_name, 'shop_name', st.shop_name);
  end if;

  /* [التهدئة] بتمنع المحاولات الغلط بس */
  if private._cool_active('supervisor', v_src) then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;

  perform private._attempt('supervisor', false, null);
  perform private._cool_hit('supervisor', v_src, 5, 25, interval '15 minutes', 60, 300);
  return json_build_object('error', 'wrong-code');
end $$;


-- =====================================================================
-- [٣] driver_login: نفس القاعدة
-- =====================================================================
create or replace function driver_login(p_code text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare d drivers; v_src text := private._src();
begin
  /* [التحقق] الأول — قبل أي تهدئة */
  select * into d from drivers
   where active and code_hash is not null
     and code_hash = extensions.crypt(p_code, code_hash) limit 1;
  if found then
    delete from login_attempts where scope = 'driver' and ok = false;
    delete from login_cooldown where scope = 'driver' and key = v_src;
    update drivers set last_login_at = now() where id = d.id;
    return json_build_object('token', private._new_session('driver', d.id),
                             'id', d.id, 'name', d.name, 'must_change', d.must_change);
  end if;

  if private._cool_active('driver', v_src) then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;

  perform private._attempt('driver', false, null);
  perform private._cool_hit('driver', v_src, 5, 25, interval '15 minutes', 60, 300);
  return json_build_object('error', 'wrong-code');
end $$;


-- =====================================================================
-- [٤] supervisor_set_code: التحقق الأول، ومفيش تهدئة عامة على code-set
--     (p_max_all = أقصى int → التهدئة العامة مابتشتغلش خالص هنا)
-- =====================================================================
create or replace function supervisor_set_code(p_new text, p_recovery text, p_old text default null)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare st settings; prob text; v_src text := private._src();
begin
  select * into st from settings where id = 1;

  if st.supervisor_code is not null then
    /* [التحقق] الأول */
    if p_old is null
       or st.supervisor_code <> extensions.crypt(p_old, st.supervisor_code) then
      /* غلط: تهدئة على المصدر بس، ومفيش قفل عام */
      if private._cool_active('code-set', v_src) then
        raise exception 'too-many-attempts' using errcode = '42900';
      end if;
      perform private._attempt('code-set', false, null);
      perform private._cool_hit('code-set', v_src, 5, 2147483647, interval '15 minutes', 60, 60);
      return json_build_object('error', 'wrong-code');
    end if;
    delete from login_attempts where scope = 'code-set' and ok = false;
    delete from login_cooldown where scope = 'code-set' and key = v_src;
  end if;

  prob := private._code_problem(p_new);
  if prob is not null then
    return json_build_object('error', prob);
  end if;

  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;

  delete from sessions where true;
  return json_build_object('ok', true);
end $$;


-- =====================================================================
-- [٥] supervisor_reset_by_recovery: كود الاسترجاع ممنوع يتقفل
--     التحقق الأول، ومفيش تهدئة عامة على code-set خالص.
-- =====================================================================
create or replace function supervisor_reset_by_recovery(p_recovery text, p_new text, p_recovery_new text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
declare st settings; prob text; v_src text := private._src();
begin
  select * into st from settings where id = 1;

  /* [التحقق] الأول — كود الاسترجاع الصح بيدخل دايمًا */
  if st.supervisor_recovery is null
     or st.supervisor_recovery <> extensions.crypt(upper(p_recovery), st.supervisor_recovery) then
    /* غلط: تهدئة على المصدر بس */
    if private._cool_active('code-set', v_src) then
      raise exception 'too-many-attempts' using errcode = '42900';
    end if;
    perform private._attempt('code-set', false, null);
    perform private._cool_hit('code-set', v_src, 5, 2147483647, interval '15 minutes', 60, 60);
    return json_build_object('error', 'wrong-recovery');
  end if;
  delete from login_attempts where scope = 'code-set' and ok = false;
  delete from login_cooldown where scope = 'code-set' and key = v_src;

  prob := private._code_problem(p_new);
  if prob is not null then
    return json_build_object('error', prob);
  end if;

  update settings set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
                      supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
                      updated_at = now()
  where id = 1;

  delete from sessions where true;
  return json_build_object('ok', true);
end $$;


-- =====================================================================
-- [٦] الصلاحيات: نفس اللي في migration التأمين — مفيش توسيع
-- =====================================================================
revoke all on function supervisor_login(text) from public;
revoke all on function driver_login(text) from public;
revoke all on function supervisor_set_code(text, text, text) from public;
revoke all on function supervisor_reset_by_recovery(text, text, text) from public;
grant execute on function supervisor_login(text) to anon, authenticated;
grant execute on function driver_login(text) to anon, authenticated;
grant execute on function supervisor_set_code(text, text, text) to anon, authenticated;
grant execute on function supervisor_reset_by_recovery(text, text, text) to anon, authenticated;


-- =====================================================================
-- [٧] فحص ذاتي بعد التنفيذ: مفيش أي استدعاء لـ_cool_check في دوال الدخول،
--     ومفيش صف تهدئة عام key='*' على الدخول.
-- =====================================================================
do $$
declare v_def text; v_star int;
begin
  foreach v_def in array array[
    'supervisor_login(text)',
    'driver_login(text)',
    'supervisor_set_code(text, text, text)',
    'supervisor_reset_by_recovery(text, text, text)'
  ] loop
    if pg_get_functiondef(v_def::regprocedure) ilike '%_cool_check%' then
      raise exception 'cooldown-v6: لسه فيه _cool_check في %', v_def;
    end if;
  end loop;

  select count(*) into v_star from login_cooldown
   where key = '*' and scope in ('supervisor', 'driver', 'code-set');
  if v_star > 0 then
    raise exception 'cooldown-v6: لسه فيه تهدئة عامة على الدخول';
  end if;
end $$;
