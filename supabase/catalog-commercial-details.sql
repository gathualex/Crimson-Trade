ALTER TABLE public."Product"
  ADD COLUMN IF NOT EXISTS "pricePerBox" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "totalBoxes" INTEGER,
  ADD COLUMN IF NOT EXISTS "complimentaryProduct" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'Product_totalBoxes_check'
      AND conrelid = 'public."Product"'::regclass
  ) THEN
    ALTER TABLE public."Product"
      ADD CONSTRAINT "Product_totalBoxes_check"
      CHECK ("totalBoxes" IS NULL OR "totalBoxes" >= 0);
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'Product_pricePerBox_check'
      AND conrelid = 'public."Product"'::regclass
  ) THEN
    ALTER TABLE public."Product"
      ADD CONSTRAINT "Product_pricePerBox_check"
      CHECK ("pricePerBox" IS NULL OR "pricePerBox" >= 0);
  END IF;
END
$$;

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

NOTIFY pgrst, 'reload schema';
