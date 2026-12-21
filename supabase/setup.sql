-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'ADMIN');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'COMPLETED', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'RESPONDED', 'CLOSED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "emailVerified" TIMESTAMP(3),
    "role" "Role" NOT NULL DEFAULT 'CUSTOMER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "company" TEXT,
    "phone" TEXT,

    CONSTRAINT "CustomerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomerAddress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT,
    "name" TEXT NOT NULL,
    "company" TEXT,
    "line1" TEXT NOT NULL,
    "line2" TEXT,
    "city" TEXT NOT NULL,
    "region" TEXT,
    "postalCode" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "phone" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CustomerAddress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "imageUrl" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "specifications" JSONB,
    "unitLabel" TEXT NOT NULL,
    "price" DECIMAL(12,2),
    "pricePerBox" DECIMAL(12,2),
    "totalBoxes" INTEGER,
    "complimentaryProduct" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "salesEnabled" BOOLEAN NOT NULL DEFAULT false,
    "verifiedInventory" BOOLEAN NOT NULL DEFAULT false,
    "restrictedCountries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Product_pricePerBox_check" CHECK ("pricePerBox" IS NULL OR "pricePerBox" >= 0),
    CONSTRAINT "Product_totalBoxes_check" CHECK ("totalBoxes" IS NULL OR "totalBoxes" >= 0)
);

-- CreateTable
CREATE TABLE "ProductReview" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reviewerName" TEXT,
    "rating" SMALLINT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProductReview_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ProductReview_rating_check" CHECK ("rating" BETWEEN 1 AND 5),
    CONSTRAINT "ProductReview_title_check" CHECK (char_length(btrim("title")) BETWEEN 3 AND 120),
    CONSTRAINT "ProductReview_body_check" CHECK (char_length(btrim("body")) BETWEEN 10 AND 2000)
);

-- CreateTable
CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inventory" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "reserved" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cart" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "guestToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CartItem" (
    "id" TEXT NOT NULL,
    "cartId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "CartItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "userId" TEXT,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "subtotal" DECIMAL(12,2) NOT NULL,
    "tax" DECIMAL(12,2) NOT NULL,
    "shipping" DECIMAL(12,2) NOT NULL,
    "total" DECIMAL(12,2) NOT NULL,
    "billingAddress" JSONB NOT NULL,
    "shippingAddress" JSONB NOT NULL,
    "deliveryInstructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT NOT NULL,
    "lotNumber" TEXT NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "quantity" INTEGER NOT NULL,
    "lineTotal" DECIMAL(12,2) NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerReference" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amount" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShippingMethod" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL(12,2),
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ShippingMethod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "carrier" TEXT,
    "trackingNumber" TEXT,
    "trackingUrl" TEXT,
    "shippedAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),

    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT,
    "product" TEXT,
    "name" TEXT NOT NULL,
    "company" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "estimatedQuantity" TEXT,
    "message" TEXT NOT NULL,
    "privacyConsent" BOOLEAN NOT NULL,
    "status" "InquiryStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InquiryNote" (
    "id" TEXT NOT NULL,
    "inquiryId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InquiryNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "companyName" TEXT NOT NULL DEFAULT 'CrimsonTrendz',
    "logoUrl" TEXT,
    "businessAddress" JSONB,
    "email" TEXT,
    "phone" TEXT,
    "whatsappNumber" TEXT,
    "whatsappMessage" TEXT NOT NULL DEFAULT 'Hello, I would like to enquire about wholesale supply.',
    "socialLinks" JSONB,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "taxRate" DECIMAL(5,4) NOT NULL DEFAULT 0,
    "shippingConfig" JSONB,
    "paymentConfig" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomepageSection" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "headline" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "imageUrl" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "HomepageSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("provider","providerAccountId")
);

-- CreateTable
CREATE TABLE "Session" (
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificationToken_pkey" PRIMARY KEY ("identifier","token")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "CustomerProfile_userId_key" ON "CustomerProfile"("userId");

-- CreateIndex
CREATE INDEX "CustomerAddress_userId_idx" ON "CustomerAddress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_name_key" ON "ProductCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ProductCategory_slug_key" ON "ProductCategory"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Product_lotNumber_key" ON "Product"("lotNumber");

-- CreateIndex
CREATE INDEX "Product_categoryId_active_idx" ON "Product"("categoryId", "active");

-- CreateIndex
DROP INDEX IF EXISTS "ProductReview_productId_userId_key";

-- CreateIndex
CREATE INDEX "ProductReview_status_createdAt_idx" ON "ProductReview"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ProductReview_userId_createdAt_idx" ON "ProductReview"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ProductImage_productId_position_idx" ON "ProductImage"("productId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "Inventory_productId_key" ON "Inventory"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "Cart_userId_key" ON "Cart"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Cart_guestToken_key" ON "Cart"("guestToken");

-- CreateIndex
CREATE UNIQUE INDEX "CartItem_cartId_productId_key" ON "CartItem"("cartId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- CreateIndex
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Payment_providerReference_idx" ON "Payment"("providerReference");

-- CreateIndex
CREATE UNIQUE INDEX "Shipment_orderId_key" ON "Shipment"("orderId");

-- CreateIndex
CREATE INDEX "Inquiry_status_createdAt_idx" ON "Inquiry"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "HomepageSection_key_key" ON "HomepageSection"("key");

-- CreateIndex
CREATE UNIQUE INDEX "Session_sessionToken_key" ON "Session"("sessionToken");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "VerificationToken_token_key" ON "VerificationToken"("token");

-- AddForeignKey
ALTER TABLE "CustomerProfile" ADD CONSTRAINT "CustomerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomerAddress" ADD CONSTRAINT "CustomerAddress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ProductCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReview" ADD CONSTRAINT "ProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inventory" ADD CONSTRAINT "Inventory_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cart" ADD CONSTRAINT "Cart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_cartId_fkey" FOREIGN KEY ("cartId") REFERENCES "Cart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InquiryNote" ADD CONSTRAINT "InquiryNote_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "Inquiry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;



ALTER TABLE "Inquiry" ADD COLUMN "userId" TEXT;

CREATE INDEX "Inquiry_userId_createdAt_idx" ON "Inquiry"("userId", "createdAt");

ALTER TABLE "Inquiry"
ADD CONSTRAINT "Inquiry_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "User" ADD COLUMN "supabaseUserId" TEXT;

CREATE UNIQUE INDEX "User_supabaseUserId_key" ON "User"("supabaseUserId");


CREATE OR REPLACE FUNCTION public.current_user_id()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT u.id
  FROM public."User" AS u
  WHERE u."supabaseUserId" = (SELECT auth.uid())::text
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public."User" AS u
    WHERE u."supabaseUserId" = (SELECT auth.uid())::text
      AND u.role = 'ADMIN'
  )
$$;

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

DROP TRIGGER IF EXISTS on_auth_user_changed ON auth.users;
CREATE TRIGGER on_auth_user_changed
AFTER INSERT OR UPDATE OF email, email_confirmed_at, raw_user_meta_data
ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.sync_auth_user();

UPDATE auth.users AS auth_user
SET raw_user_meta_data = auth_user.raw_user_meta_data
WHERE auth_user.email IS NOT NULL
  AND auth_user.email_confirmed_at IS NOT NULL;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'User', 'CustomerProfile', 'CustomerAddress', 'ProductCategory', 'Product', 'ProductReview',
    'ProductImage', 'Inventory', 'Cart', 'CartItem', 'Order', 'OrderItem',
    'Payment', 'ShippingMethod', 'Shipment', 'Inquiry', 'InquiryNote',
    'WebsiteSettings', 'HomepageSection', 'Account', 'Session', 'VerificationToken'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
  END LOOP;
END
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public."User",
  public."CustomerProfile",
  public."CustomerAddress",
  public."ProductCategory",
  public."Product",
  public."ProductReview",
  public."ProductImage",
  public."Inventory",
  public."Cart",
  public."CartItem",
  public."Order",
  public."OrderItem",
  public."Payment",
  public."ShippingMethod",
  public."Shipment",
  public."Inquiry",
  public."InquiryNote",
  public."WebsiteSettings",
  public."HomepageSection"
TO anon, authenticated;

REVOKE INSERT ON TABLE public."Inquiry" FROM anon;

CREATE POLICY user_read_self_or_admin ON public."User"
  FOR SELECT TO authenticated
  USING ("supabaseUserId" = (SELECT auth.uid())::text OR (SELECT public.is_admin()));
CREATE POLICY user_admin_manage ON public."User"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY profile_manage_self_or_admin ON public."CustomerProfile"
  FOR ALL TO authenticated
  USING ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()))
  WITH CHECK ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()));

CREATE POLICY address_manage_self_or_admin ON public."CustomerAddress"
  FOR ALL TO authenticated
  USING ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()))
  WITH CHECK ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()));

CREATE POLICY category_read_active_or_admin ON public."ProductCategory"
  FOR SELECT TO anon, authenticated
  USING (active OR (SELECT public.is_admin()));
CREATE POLICY category_admin_manage ON public."ProductCategory"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY product_read_active_or_admin ON public."Product"
  FOR SELECT TO anon, authenticated
  USING (active OR (SELECT public.is_admin()));
CREATE POLICY product_admin_manage ON public."Product"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY image_read_active_product_or_admin ON public."ProductImage"
  FOR SELECT TO anon, authenticated
  USING (
    (SELECT public.is_admin())
    OR EXISTS (
      SELECT 1 FROM public."Product" AS p
      WHERE p.id = "ProductImage"."productId" AND p.active
    )
  );
CREATE POLICY image_admin_manage ON public."ProductImage"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY inventory_admin_manage ON public."Inventory"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY cart_manage_owner_or_admin ON public."Cart"
  FOR ALL TO authenticated
  USING ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()))
  WITH CHECK ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()));
CREATE POLICY cart_item_manage_owner_or_admin ON public."CartItem"
  FOR ALL TO authenticated
  USING (
    (SELECT public.is_admin())
    OR EXISTS (
      SELECT 1 FROM public."Cart" AS c
      WHERE c.id = "CartItem"."cartId" AND c."userId" = (SELECT public.current_user_id())
    )
  )
  WITH CHECK (
    (SELECT public.is_admin())
    OR EXISTS (
      SELECT 1 FROM public."Cart" AS c
      WHERE c.id = "CartItem"."cartId" AND c."userId" = (SELECT public.current_user_id())
    )
  );

CREATE POLICY order_read_owner_or_admin ON public."Order"
  FOR SELECT TO authenticated
  USING ("userId" = (SELECT public.current_user_id()) OR (SELECT public.is_admin()));
CREATE POLICY order_admin_manage ON public."Order"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY order_item_read_owner_or_admin ON public."OrderItem"
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_admin())
    OR EXISTS (
      SELECT 1 FROM public."Order" AS o
      WHERE o.id = "OrderItem"."orderId" AND o."userId" = (SELECT public.current_user_id())
    )
  );
CREATE POLICY order_item_admin_manage ON public."OrderItem"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY payment_read_owner_or_admin ON public."Payment"
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_admin())
    OR EXISTS (
      SELECT 1 FROM public."Order" AS o
      WHERE o.id = "Payment"."orderId" AND o."userId" = (SELECT public.current_user_id())
    )
  );
CREATE POLICY payment_admin_manage ON public."Payment"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY shipping_read_active_or_admin ON public."ShippingMethod"
  FOR SELECT TO anon, authenticated
  USING (active OR (SELECT public.is_admin()));
CREATE POLICY shipping_admin_manage ON public."ShippingMethod"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY shipment_read_owner_or_admin ON public."Shipment"
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_admin())
    OR EXISTS (
      SELECT 1 FROM public."Order" AS o
      WHERE o.id = "Shipment"."orderId" AND o."userId" = (SELECT public.current_user_id())
    )
  );
CREATE POLICY shipment_admin_manage ON public."Shipment"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY inquiry_read_owner_or_admin ON public."Inquiry"
  FOR SELECT TO authenticated
  USING (
    "userId" = (SELECT public.current_user_id())
    OR LOWER(email) = LOWER((SELECT auth.jwt() ->> 'email'))
    OR (SELECT public.is_admin())
  );
CREATE POLICY inquiry_insert_customer ON public."Inquiry"
  FOR INSERT TO authenticated
  WITH CHECK (
    "userId" = (SELECT public.current_user_id())
    AND LOWER(email) = LOWER((SELECT auth.jwt() ->> 'email'))
    AND "privacyConsent"
  );
CREATE POLICY inquiry_admin_manage ON public."Inquiry"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY inquiry_note_admin_manage ON public."InquiryNote"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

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

REVOKE ALL ON TABLE public."ProductReview" FROM anon, authenticated;
GRANT SELECT (id, "productId", "reviewerName", rating, title, body, status, "createdAt")
  ON public."ProductReview" TO anon;
GRANT SELECT (id, "productId", "userId", "reviewerName", rating, title, body, status, "createdAt")
  ON public."ProductReview" TO authenticated;
GRANT INSERT (id, "productId", "userId", "reviewerName", rating, title, body, status, "createdAt", "updatedAt")
  ON public."ProductReview" TO authenticated;
GRANT UPDATE (status, "updatedAt")
  ON public."ProductReview" TO authenticated;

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
REVOKE ALL ON TABLE public."WebsiteSettings" FROM anon, authenticated;
GRANT SELECT ("id", "companyName", email, phone, "whatsappNumber", "whatsappMessage", currency, "taxRate")
  ON public."WebsiteSettings" TO anon, authenticated;
GRANT INSERT ("id", "companyName", email, phone, "whatsappNumber", "whatsappMessage", currency, "taxRate", "updatedAt")
  ON public."WebsiteSettings" TO authenticated;
GRANT UPDATE ("id", "companyName", email, phone, "whatsappNumber", "whatsappMessage", currency, "taxRate", "updatedAt")
  ON public."WebsiteSettings" TO authenticated;
GRANT INSERT, UPDATE ON TABLE public."WebsiteSettings" TO authenticated;

CREATE POLICY homepage_read_active_or_admin ON public."HomepageSection"
  FOR SELECT TO anon, authenticated
  USING (active OR (SELECT public.is_admin()));
CREATE POLICY homepage_admin_manage ON public."HomepageSection"
  FOR ALL TO authenticated
  USING ((SELECT public.is_admin()))
  WITH CHECK ((SELECT public.is_admin()));

CREATE VIEW public."StoreAvailability" AS
SELECT
  i."productId",
  (i.quantity > i.reserved) AS available
FROM public."Inventory" AS i
JOIN public."Product" AS p ON p.id = i."productId"
WHERE p.active AND p."verifiedInventory";

GRANT SELECT ON public."StoreAvailability" TO anon, authenticated;

REVOKE ALL ON TABLE public."Account", public."Session", public."VerificationToken"
  FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_product(p_product_id text, p_changes jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_product public."Product"%ROWTYPE;
  next_price numeric;
  next_active boolean;
  next_sales_enabled boolean;
  next_verified_inventory boolean;
  next_stock integer;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT * INTO current_product
  FROM public."Product"
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  next_price := CASE
    WHEN p_changes ? 'priceCents' AND p_changes->'priceCents' = 'null'::jsonb THEN NULL
    WHEN p_changes ? 'priceCents' THEN (p_changes->>'priceCents')::numeric / 100
    ELSE current_product.price
  END;
  next_active := COALESCE((p_changes->>'active')::boolean, current_product.active);
  next_sales_enabled := COALESCE((p_changes->>'salesEnabled')::boolean, current_product."salesEnabled");
  next_verified_inventory := COALESCE((p_changes->>'verifiedInventory')::boolean, current_product."verifiedInventory");

  SELECT COALESCE((p_changes->>'stock')::integer, i.quantity, 0)
  INTO next_stock
  FROM public."Inventory" AS i
  WHERE i."productId" = p_product_id;
  IF NOT FOUND THEN
    next_stock := COALESCE((p_changes->>'stock')::integer, 0);
  END IF;

  IF p_changes ? 'stock' AND EXISTS (
    SELECT 1
    FROM public."Inventory"
    WHERE "productId" = p_product_id
      AND reserved > (p_changes->>'stock')::integer
  ) THEN
    RAISE EXCEPTION 'Stock cannot be reduced below units already reserved for orders';
  END IF;

  IF next_sales_enabled AND (
    NOT next_active OR next_price IS NULL OR next_price <= 0
    OR NOT next_verified_inventory OR next_stock <= 0
  ) THEN
    RAISE EXCEPTION 'Online sales require an active product, verified price, and verified stock';
  END IF;

  UPDATE public."Product"
  SET name = COALESCE(p_changes->>'name', name),
      description = COALESCE(p_changes->>'description', description),
      "unitLabel" = COALESCE(p_changes->>'unitLabel', "unitLabel"),
      price = next_price,
      "pricePerBox" = CASE
        WHEN p_changes ? 'pricePerBoxCents' AND p_changes->'pricePerBoxCents' = 'null'::jsonb THEN NULL
        WHEN p_changes ? 'pricePerBoxCents' THEN (p_changes->>'pricePerBoxCents')::numeric / 100
        ELSE "pricePerBox"
      END,
      "totalBoxes" = CASE
        WHEN p_changes ? 'totalBoxes' AND p_changes->'totalBoxes' = 'null'::jsonb THEN NULL
        WHEN p_changes ? 'totalBoxes' THEN (p_changes->>'totalBoxes')::integer
        ELSE "totalBoxes"
      END,
      "complimentaryProduct" = CASE
        WHEN p_changes ? 'complimentaryProduct' THEN NULLIF(p_changes->>'complimentaryProduct', '')
        ELSE "complimentaryProduct"
      END,
      active = next_active,
      "salesEnabled" = next_sales_enabled,
      "restrictedCountries" = CASE
        WHEN p_changes ? 'restrictedCountries'
        THEN ARRAY(SELECT jsonb_array_elements_text(p_changes->'restrictedCountries'))
        ELSE "restrictedCountries"
      END,
      featured = COALESCE((p_changes->>'featured')::boolean, featured),
      "verifiedInventory" = next_verified_inventory,
      "updatedAt" = NOW()
  WHERE id = p_product_id;

  IF p_changes ? 'stock' THEN
    INSERT INTO public."Inventory" (id, "productId", quantity, reserved, "updatedAt")
    VALUES (gen_random_uuid()::text, p_product_id, (p_changes->>'stock')::integer, 0, NOW())
    ON CONFLICT ("productId") DO UPDATE
      SET quantity = EXCLUDED.quantity, "updatedAt" = NOW();
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_product(text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_product(text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_update_order(
  p_order_id text,
  p_status text,
  p_carrier text,
  p_tracking_number text,
  p_tracking_url text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_order public."Order"%ROWTYPE;
  item_record record;
  has_shipment boolean;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Administrator access required';
  END IF;

  SELECT * INTO current_order
  FROM public."Order"
  WHERE id = p_order_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF p_status = 'CANCELLED' AND current_order.status = 'PENDING' THEN
    FOR item_record IN
      SELECT "productId", quantity
      FROM public."OrderItem"
      WHERE "orderId" = p_order_id AND "productId" IS NOT NULL
    LOOP
      UPDATE public."Inventory"
      SET reserved = GREATEST(0, reserved - item_record.quantity),
          "updatedAt" = NOW()
      WHERE "productId" = item_record."productId";
    END LOOP;

    UPDATE public."Payment"
    SET status = 'FAILED'
    WHERE "orderId" = p_order_id AND status = 'PENDING';
  END IF;

  UPDATE public."Order"
  SET status = p_status::public."OrderStatus", "updatedAt" = NOW()
  WHERE id = p_order_id;

  has_shipment := COALESCE(p_carrier, '') <> ''
    OR COALESCE(p_tracking_number, '') <> ''
    OR COALESCE(p_tracking_url, '') <> '';
  IF has_shipment THEN
    INSERT INTO public."Shipment" (id, "orderId", carrier, "trackingNumber", "trackingUrl")
    VALUES (gen_random_uuid()::text, p_order_id, p_carrier, p_tracking_number, p_tracking_url)
    ON CONFLICT ("orderId") DO UPDATE
      SET carrier = EXCLUDED.carrier,
          "trackingNumber" = EXCLUDED."trackingNumber",
          "trackingUrl" = EXCLUDED."trackingUrl";
  END IF;

  RETURN p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order(text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_order(text, text, text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_checkout_order(p_order jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  item_record record;
  order_id text := p_order->>'id';
  payment_provider text;
BEGIN
  payment_provider := COALESCE(NULLIF(p_order->'payment'->>'provider', ''), 'stripe');
  IF payment_provider NOT IN ('stripe', 'manual') THEN
    RAISE EXCEPTION 'Unsupported payment provider';
  END IF;

  FOR item_record IN
    SELECT * FROM jsonb_to_recordset(p_order->'items') AS item(
      id text,
      "productId" text,
      "productName" text,
      "lotNumber" text,
      "unitPrice" numeric,
      quantity integer,
      "lineTotal" numeric
    )
  LOOP
    UPDATE public."Inventory" AS i
    SET reserved = i.reserved + item_record.quantity,
        "updatedAt" = NOW()
    FROM public."Product" AS p
    WHERE i."productId" = item_record."productId"
      AND p.id = i."productId"
      AND p.active
      AND p."salesEnabled"
      AND p."verifiedInventory"
      AND p.price = item_record."unitPrice"
      AND i.quantity - i.reserved >= item_record.quantity;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product is unavailable or inventory changed during checkout';
    END IF;
  END LOOP;

  INSERT INTO public."Order" (
    id, "orderNumber", "userId", status, currency, subtotal, tax, shipping, total,
    "billingAddress", "shippingAddress", "deliveryInstructions", "createdAt", "updatedAt"
  )
  VALUES (
    order_id, p_order->>'orderNumber', NULLIF(p_order->>'userId', ''),
    'PENDING', p_order->>'currency',
    (p_order->>'subtotal')::numeric, (p_order->>'tax')::numeric,
    (p_order->>'shipping')::numeric, (p_order->>'total')::numeric,
    p_order->'billingAddress', p_order->'shippingAddress',
    p_order->>'deliveryInstructions', NOW(), NOW()
  );

  INSERT INTO public."OrderItem" (
    id, "orderId", "productId", "productName", "lotNumber", "unitPrice", quantity, "lineTotal"
  )
  SELECT
    item.id, order_id, item."productId", item."productName", item."lotNumber",
    item."unitPrice", item.quantity, item."lineTotal"
  FROM jsonb_to_recordset(p_order->'items') AS item(
    id text,
    "productId" text,
    "productName" text,
    "lotNumber" text,
    "unitPrice" numeric,
    quantity integer,
    "lineTotal" numeric
  );

  INSERT INTO public."Payment" (
    id, "orderId", provider, status, amount, currency, "createdAt"
  )
  VALUES (
    p_order->'payment'->>'id', order_id, payment_provider, 'PENDING',
    (p_order->'payment'->>'amount')::numeric,
    p_order->'payment'->>'currency',
    NOW()
  );

  RETURN order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_checkout_order(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_checkout_order(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.create_manual_order(p_order jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN public.create_checkout_order(
    jsonb_set(p_order, '{payment,provider}', '"manual"'::jsonb, true)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_manual_order(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_manual_order(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.reconcile_stripe_order(
  p_order_id text,
  p_checkout_session_id text,
  p_paid boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_order public."Order"%ROWTYPE;
  item_record record;
BEGIN
  SELECT * INTO current_order
  FROM public."Order"
  WHERE id = p_order_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF p_paid THEN
    IF current_order.status IN ('PAID', 'COMPLETED') THEN
      RETURN true;
    END IF;
    IF current_order.status <> 'PENDING' THEN
      RETURN false;
    END IF;

    FOR item_record IN
      SELECT "productId", quantity
      FROM public."OrderItem"
      WHERE "orderId" = p_order_id AND "productId" IS NOT NULL
    LOOP
      UPDATE public."Inventory"
      SET quantity = quantity - item_record.quantity,
          reserved = GREATEST(0, reserved - item_record.quantity),
          "updatedAt" = NOW()
      WHERE "productId" = item_record."productId"
        AND quantity >= item_record.quantity;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Reserved inventory could not be reconciled';
      END IF;
    END LOOP;

    UPDATE public."Order"
    SET status = 'PAID', "updatedAt" = NOW()
    WHERE id = p_order_id;
    UPDATE public."Payment"
    SET status = 'PAID', "verifiedAt" = NOW(), "providerReference" = p_checkout_session_id
    WHERE "orderId" = p_order_id AND provider = 'stripe';
  ELSE
    IF current_order.status <> 'PENDING' THEN
      RETURN true;
    END IF;

    FOR item_record IN
      SELECT "productId", quantity
      FROM public."OrderItem"
      WHERE "orderId" = p_order_id AND "productId" IS NOT NULL
    LOOP
      UPDATE public."Inventory"
      SET reserved = GREATEST(0, reserved - item_record.quantity),
          "updatedAt" = NOW()
      WHERE "productId" = item_record."productId";
    END LOOP;

    UPDATE public."Order"
    SET status = 'CANCELLED', "updatedAt" = NOW()
    WHERE id = p_order_id;
    UPDATE public."Payment"
    SET status = 'FAILED', "providerReference" = p_checkout_session_id
    WHERE "orderId" = p_order_id AND provider = 'stripe';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.reconcile_stripe_order(text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reconcile_stripe_order(text, text, boolean) TO service_role;

INSERT INTO public."ProductCategory" (id, name, slug, description)
VALUES
  (gen_random_uuid()::text, 'Factory Cases', 'factory-cases', 'Case quantities for wholesale replenishment.'),
  (gen_random_uuid()::text, 'Foam Factory Skids', 'foam-factory-skids', 'Skid quantities arranged for larger wholesale orders.'),
  (gen_random_uuid()::text, 'Bulk Pallets', 'bulk-pallets', 'Pallet-volume configurations for wholesale buyers.')
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name, description = EXCLUDED.description;

DO $$
DECLARE
  catalog_row record;
  category_id text;
  product_id text;
  image_url text;
  unit_kind text;
BEGIN
  FOR catalog_row IN
    SELECT * FROM (VALUES
      ('factory-cases', 'Factory Cases', 'Lot A', 1),
      ('factory-cases', 'Factory Cases', 'Lot B', 2),
      ('factory-cases', 'Factory Cases', 'Lot C', 3),
      ('factory-cases', 'Factory Cases', 'Lot D', 4),
      ('factory-cases', 'Factory Cases', 'Lot E', 5),
      ('factory-cases', 'Factory Cases', 'Lot F', 6),
      ('foam-factory-skids', 'Foam Factory Skids', 'Lot H', 1),
      ('foam-factory-skids', 'Foam Factory Skids', 'Lot 2H', 2),
      ('bulk-pallets', 'Bulk Pallets', 'Lot P1', 1),
      ('bulk-pallets', 'Bulk Pallets', 'Lot P2', 2),
      ('bulk-pallets', 'Bulk Pallets', 'Lot P3', 3)
    ) AS entries(category_slug, category_name, lot_number, case_count)
  LOOP
    SELECT id INTO category_id
    FROM public."ProductCategory"
    WHERE slug = catalog_row.category_slug;

    unit_kind := regexp_replace(catalog_row.category_name, 's$', '');
    product_id := NULL;
    INSERT INTO public."Product" (
      id, slug, name, "lotNumber", description, "unitLabel", price,
      "categoryId", "updatedAt"
    )
    VALUES (
      gen_random_uuid()::text,
      lower(replace(catalog_row.lot_number, ' ', '-')),
      catalog_row.category_name || ' — ' || catalog_row.lot_number,
      catalog_row.lot_number,
      'Sample catalog entry. Confirm actual specifications, pricing and inventory with the CrimsonTrendz team before purchase.',
      catalog_row.case_count || ' ' || unit_kind || CASE WHEN catalog_row.case_count = 1 THEN '' ELSE 's' END,
      NULL,
      category_id,
      NOW()
    )
    ON CONFLICT (slug) DO NOTHING
    RETURNING id INTO product_id;

    IF product_id IS NOT NULL THEN
      image_url := CASE catalog_row.category_slug
        WHEN 'factory-cases' THEN '/images/cases.svg'
        WHEN 'bulk-pallets' THEN '/images/pallets.svg'
        ELSE '/images/skids.svg'
      END;

      INSERT INTO public."ProductImage" (id, "productId", url, alt, position)
      VALUES (
        gen_random_uuid()::text,
        product_id,
        image_url,
        'Illustrative ' || lower(catalog_row.category_name) || ' catalog artwork',
        0
      );
      INSERT INTO public."Inventory" (id, "productId", quantity, reserved, "updatedAt")
      VALUES (gen_random_uuid()::text, product_id, 0, 0, NOW());
    END IF;
  END LOOP;
END
$$;

UPDATE public."Product" AS product
SET name = catalog.name,
    "unitLabel" = catalog.unit_label,
    description = catalog.description,
    price = catalog.price,
    "pricePerBox" = catalog.price_per_box,
    "totalBoxes" = catalog.total_boxes,
    "complimentaryProduct" = catalog.complimentary_product,
    "updatedAt" = NOW()
FROM (VALUES
  ('Lot A', 'Kirkland Signature Minoxidil 5% Liquid - 1 Factory Case', '1 Factory Case', 360::numeric, 30::numeric, 12, 'One factory case containing 12 blue boxes, providing a 72-month supply. Includes complimentary 100 PCS 3ML dropper pipettes.', '100 PCS 3ML Dropper Pipettes'),
  ('Lot B', 'Kirkland Signature Minoxidil 5% Liquid - 2 Factory Cases', '2 Factory Cases', 720::numeric, 30::numeric, 24, 'Two factory cases containing 24 blue boxes, providing a 144-month supply. Includes complimentary 100 PCS 3ML dropper pipettes.', '100 PCS 3ML Dropper Pipettes'),
  ('Lot C', 'Kirkland Signature Minoxidil 5% Liquid - 3 Factory Cases', '3 Factory Cases', 1080::numeric, 30::numeric, 36, 'Three factory cases containing 36 blue boxes, providing a 216-month supply. Includes complimentary 200 PCS 3ML dropper pipettes.', '200 PCS 3ML Dropper Pipettes'),
  ('Lot D', 'Kirkland Signature Minoxidil 5% Liquid - 4 Factory Cases', '4 Factory Cases', 1440::numeric, 30::numeric, 48, 'Four factory cases containing 48 blue boxes, providing a 288-month supply. Includes complimentary 300 PCS 3ML dropper pipettes.', '300 PCS 3ML Dropper Pipettes'),
  ('Lot E', 'Kirkland Signature Minoxidil 5% Liquid - 5 Factory Cases', '5 Factory Cases', 1800::numeric, 30::numeric, 60, 'Five factory cases containing 60 blue boxes, providing a 360-month supply. Includes complimentary 300 PCS 3ML dropper pipettes.', '300 PCS 3ML Dropper Pipettes'),
  ('Lot F', 'Kirkland Signature Minoxidil 5% Liquid - 6 Factory Cases', '6 Factory Cases', 2160::numeric, 30::numeric, 72, 'Six factory cases containing 72 blue boxes, providing a 432-month supply. Includes complimentary 400 PCS 3ML dropper pipettes.', '400 PCS 3ML Dropper Pipettes'),
  ('Lot H', 'Kirkland Signature Minoxidil 5% Foam - 1 Factory Skid', '1 Factory Skid', 770::numeric, NULL::numeric, 10, 'One factory skid containing 10 blue boxes, providing a 60-month supply.', NULL),
  ('Lot 2H', 'Kirkland Signature Minoxidil 5% Foam - 2 Factory Skids', '2 Factory Skids', 1500::numeric, NULL::numeric, 20, 'Two factory skids containing 20 blue boxes, providing a 120-month supply.', NULL),
  ('Lot P1', '1 Pallet of Kirkland Signature Minoxidil 5% Solution', '1 Pallet', 16128::numeric, 28::numeric, 576, 'One pallet contains 48 factory-sealed cases and 576 blue boxes, providing a 3,456-month supply. Includes complimentary 3000 PCS 3ML dropper pipettes.', '3000 PCS 3ML Dropper Pipettes'),
  ('Lot P2', '2 Pallets of Kirkland Signature Minoxidil 5% Solution', '2 Pallets', 32256::numeric, 28::numeric, 1152, 'Two pallets contain 96 factory-sealed cases and 1,152 blue boxes, providing a 6,912-month supply. Includes complimentary 5000 PCS 3ML dropper pipettes.', '5000 PCS 3ML Dropper Pipettes'),
  ('Lot P3', '3 Pallets of Kirkland Signature Minoxidil 5% Solution', '3 Pallets', 48384::numeric, 28::numeric, 1728, 'Three pallets contain 144 factory-sealed cases and 1,728 blue boxes, providing a 10,368-month supply. Includes complimentary 5000 PCS 3ML dropper pipettes.', '5000 PCS 3ML Dropper Pipettes')
) AS catalog(lot_number, name, unit_label, price, price_per_box, total_boxes, description, complimentary_product)
WHERE product."lotNumber" = catalog.lot_number;

INSERT INTO public."ShippingMethod" (id, name, description, price, active)
SELECT gen_random_uuid()::text, carrier.name, carrier.description, NULL, true
FROM (VALUES
  ('UPS', 'UPS delivery. Shipping cost and service are confirmed by quote.'),
  ('FedEx', 'FedEx delivery. Shipping cost and service are confirmed by quote.'),
  ('NEX', 'NEX delivery. Shipping cost and service are confirmed by quote.')
) AS carrier(name, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public."ShippingMethod" AS existing
  WHERE LOWER(existing.name) = LOWER(carrier.name)
);

INSERT INTO public."WebsiteSettings" (id, "companyName", currency, "updatedAt")
VALUES ('default', 'CrimsonTrendz', 'USD', NOW())
ON CONFLICT (id) DO NOTHING;

NOTIFY pgrst, 'reload schema';
