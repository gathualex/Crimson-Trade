DROP POLICY IF EXISTS product_review_insert_customer ON public."ProductReview";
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

DROP POLICY IF EXISTS inquiry_insert_guest ON public."Inquiry";
DROP POLICY IF EXISTS inquiry_insert_customer ON public."Inquiry";
CREATE POLICY inquiry_insert_customer ON public."Inquiry"
  FOR INSERT TO authenticated
  WITH CHECK (
    "userId" = (SELECT public.current_user_id())
    AND LOWER(email) = LOWER((SELECT auth.jwt() ->> 'email'))
    AND "privacyConsent"
  );

REVOKE INSERT ON TABLE public."Inquiry" FROM anon;
NOTIFY pgrst, 'reload schema';
