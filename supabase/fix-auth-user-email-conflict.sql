CREATE OR REPLACE FUNCTION public.sync_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  local_user_id text;
  display_name text;
BEGIN
  IF NEW.email IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.email_confirmed_at IS NULL
     AND NOT EXISTS (
       SELECT 1
       FROM public."User"
       WHERE "supabaseUserId" = NEW.id::text
     ) THEN
    RETURN NEW;
  END IF;

  display_name := COALESCE(
    NULLIF(LEFT(BTRIM(NEW.raw_user_meta_data ->> 'name'), 160), ''),
    NULLIF(LEFT(BTRIM(NEW.raw_user_meta_data ->> 'full_name'), 160), '')
  );

  SELECT id
  INTO local_user_id
  FROM public."User"
  WHERE "supabaseUserId" = NEW.id::text
  LIMIT 1;

  IF local_user_id IS NULL THEN
    SELECT id
    INTO local_user_id
    FROM public."User"
    WHERE email = LOWER(NEW.email)
      AND "supabaseUserId" IS NULL
    LIMIT 1;
  END IF;

  IF local_user_id IS NULL THEN
    local_user_id := NEW.id::text;
    INSERT INTO public."User" AS current_user_record (
      id, "supabaseUserId", name, email, "emailVerified", role, "createdAt", "updatedAt"
    )
    VALUES (
      local_user_id,
      local_user_id,
      display_name,
      LOWER(NEW.email),
      NEW.email_confirmed_at,
      'CUSTOMER',
      NOW(),
      NOW()
    )
    ON CONFLICT ("supabaseUserId") DO UPDATE
      SET email = LOWER(EXCLUDED.email),
          "emailVerified" = COALESCE(current_user_record."emailVerified", EXCLUDED."emailVerified"),
          name = COALESCE(current_user_record.name, EXCLUDED.name),
          "updatedAt" = NOW()
    RETURNING id INTO local_user_id;
  ELSE
    UPDATE public."User" AS current_user_record
    SET "supabaseUserId" = NEW.id::text,
        email = LOWER(NEW.email),
        "emailVerified" = COALESCE(current_user_record."emailVerified", NEW.email_confirmed_at),
        name = COALESCE(current_user_record.name, display_name),
        "updatedAt" = NOW()
    WHERE id = local_user_id;
  END IF;

  INSERT INTO public."CustomerProfile" AS current_profile (id, "userId", company, phone)
  VALUES (
    gen_random_uuid()::text,
    local_user_id,
    NULLIF(LEFT(BTRIM(NEW.raw_user_meta_data ->> 'company'), 160), ''),
    NULLIF(LEFT(BTRIM(NEW.raw_user_meta_data ->> 'phone'), 30), '')
  )
  ON CONFLICT ("userId") DO UPDATE
    SET company = COALESCE(current_profile.company, EXCLUDED.company),
        phone = COALESCE(current_profile.phone, EXCLUDED.phone);

  RETURN NEW;
END;
$$;

UPDATE auth.users AS auth_user
SET raw_user_meta_data = auth_user.raw_user_meta_data
WHERE auth_user.email IS NOT NULL
  AND auth_user.email_confirmed_at IS NOT NULL;
