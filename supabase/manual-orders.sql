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

NOTIFY pgrst, 'reload schema';
