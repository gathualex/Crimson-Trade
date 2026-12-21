ALTER TABLE public."ProductReview"
  ADD COLUMN IF NOT EXISTS "reviewerName" TEXT;

GRANT SELECT (id, "productId", "reviewerName", rating, title, body, status, "createdAt")
  ON public."ProductReview" TO anon;
GRANT SELECT (id, "productId", "userId", "reviewerName", rating, title, body, status, "createdAt")
  ON public."ProductReview" TO authenticated;
GRANT INSERT (id, "productId", "userId", "reviewerName", rating, title, body, status, "createdAt", "updatedAt")
  ON public."ProductReview" TO authenticated;

NOTIFY pgrst, 'reload schema';
