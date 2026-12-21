GRANT INSERT, UPDATE ON TABLE public."WebsiteSettings" TO authenticated;

NOTIFY pgrst, 'reload schema';
