DROP VIEW IF EXISTS public."PublicWebsiteSettings";

REVOKE ALL ON TABLE public."WebsiteSettings" FROM anon, authenticated;
GRANT SELECT ("id", "companyName", email, phone, "whatsappNumber", "whatsappMessage", currency, "taxRate")
  ON public."WebsiteSettings" TO anon, authenticated;
GRANT INSERT ("id", "companyName", email, phone, "whatsappNumber", "whatsappMessage", currency, "taxRate", "updatedAt")
  ON public."WebsiteSettings" TO authenticated;
GRANT UPDATE ("id", "companyName", email, phone, "whatsappNumber", "whatsappMessage", currency, "taxRate", "updatedAt")
  ON public."WebsiteSettings" TO authenticated;
GRANT INSERT, UPDATE ON TABLE public."WebsiteSettings" TO authenticated;

DROP POLICY IF EXISTS settings_admin_read ON public."WebsiteSettings";
DROP POLICY IF EXISTS settings_public_read_or_admin ON public."WebsiteSettings";
DROP POLICY IF EXISTS settings_admin_manage ON public."WebsiteSettings";
CREATE POLICY settings_public_read_or_admin ON public."WebsiteSettings"
  FOR SELECT TO anon, authenticated
  USING (id = 'default' OR (SELECT public.is_admin()));
CREATE POLICY settings_admin_manage ON public."WebsiteSettings"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

NOTIFY pgrst, 'reload schema';
