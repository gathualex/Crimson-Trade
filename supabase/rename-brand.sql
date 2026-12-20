UPDATE public."WebsiteSettings"
SET "companyName" = 'CrimsonTrendz'
WHERE "id" = 'default'
  AND "companyName" = 'Crimson Trade';

NOTIFY pgrst, 'reload schema';
