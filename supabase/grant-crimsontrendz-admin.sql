DO $$
DECLARE
  updated_users integer;
BEGIN
  UPDATE public."User"
  SET role = 'ADMIN'::public."Role",
      "updatedAt" = NOW()
  WHERE LOWER(email) = 'crimsontrendz@gmail.com';

  GET DIAGNOSTICS updated_users = ROW_COUNT;

  IF updated_users <> 1 THEN
    RAISE EXCEPTION
      'Expected exactly one user for crimsontrendz@gmail.com, updated % rows',
      updated_users;
  END IF;
END;
$$;
