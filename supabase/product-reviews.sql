DO $$
BEGIN
  CREATE TYPE public."ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS public."ProductReview" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "reviewerName" TEXT,
  "rating" SMALLINT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" public."ReviewStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ProductReview_productId_fkey" FOREIGN KEY ("productId")
    REFERENCES public."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ProductReview_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES public."User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ProductReview_rating_check" CHECK ("rating" BETWEEN 1 AND 5),
  CONSTRAINT "ProductReview_title_check" CHECK (char_length(btrim("title")) BETWEEN 3 AND 120),
  CONSTRAINT "ProductReview_body_check" CHECK (char_length(btrim("body")) BETWEEN 10 AND 2000)
);

ALTER TABLE public."ProductReview"
  ADD COLUMN IF NOT EXISTS "reviewerName" TEXT;

DROP INDEX IF EXISTS "ProductReview_productId_userId_key";

CREATE UNIQUE INDEX IF NOT EXISTS "ProductReview_productId_userId_key"
  ON public."ProductReview"("productId", "userId");
CREATE INDEX IF NOT EXISTS "ProductReview_status_createdAt_idx"
  ON public."ProductReview"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ProductReview_userId_createdAt_idx"
  ON public."ProductReview"("userId", "createdAt");

ALTER TABLE public."ProductReview" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."ProductReview" FROM anon, authenticated;
GRANT SELECT (id, "productId", "reviewerName", rating, title, body, status, "createdAt")
  ON public."ProductReview" TO anon;
GRANT SELECT (id, "productId", "userId", "reviewerName", rating, title, body, status, "createdAt")
  ON public."ProductReview" TO authenticated;
GRANT INSERT (id, "productId", "userId", "reviewerName", rating, title, body, status, "createdAt", "updatedAt")
  ON public."ProductReview" TO authenticated;
GRANT UPDATE (status, "updatedAt")
  ON public."ProductReview" TO authenticated;

DROP POLICY IF EXISTS product_review_read_approved_or_owner_or_admin ON public."ProductReview";
DROP POLICY IF EXISTS product_review_insert_customer ON public."ProductReview";
DROP POLICY IF EXISTS product_review_admin_manage ON public."ProductReview";
DROP POLICY IF EXISTS inquiry_insert_guest ON public."Inquiry";
DROP POLICY IF EXISTS inquiry_insert_customer ON public."Inquiry";

CREATE POLICY product_review_read_approved_or_owner_or_admin ON public."ProductReview"
  FOR SELECT TO anon, authenticated
  USING (
    status = 'APPROVED'
    OR "userId" = (SELECT public.current_user_id())
    OR (SELECT public.is_admin())
  );
CREATE POLICY product_review_insert_customer ON public."ProductReview"
  FOR INSERT TO authenticated
  WITH CHECK (
    "userId" = (SELECT public.current_user_id())
    AND status = 'PENDING'
    AND EXISTS (
      SELECT 1
      FROM public."Product" AS product
      WHERE product.id = "ProductReview"."productId"
        AND product.active
    )
    AND EXISTS (
      SELECT 1
      FROM public."OrderItem" AS order_item
      JOIN public."Order" AS customer_order ON customer_order.id = order_item."orderId"
      WHERE order_item."productId" = "ProductReview"."productId"
        AND customer_order."userId" = (SELECT public.current_user_id())
        AND customer_order.status IN ('PAID', 'PROCESSING', 'COMPLETED')
    )
  );
CREATE POLICY product_review_admin_manage ON public."ProductReview"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

DROP POLICY IF EXISTS inquiry_read_owner_or_admin ON public."Inquiry";
CREATE POLICY inquiry_insert_customer ON public."Inquiry"
  FOR INSERT TO authenticated
  WITH CHECK (
    "userId" = (SELECT public.current_user_id())
    AND LOWER(email) = LOWER((SELECT auth.jwt() ->> 'email'))
    AND "privacyConsent"
  );

REVOKE INSERT ON TABLE public."Inquiry" FROM anon;

CREATE POLICY inquiry_read_owner_or_admin ON public."Inquiry"
  FOR SELECT TO authenticated
  USING (
    "userId" = (SELECT public.current_user_id())
    OR LOWER(email) = LOWER((SELECT auth.jwt() ->> 'email'))
    OR (SELECT public.is_admin())
  );

NOTIFY pgrst, 'reload schema';
