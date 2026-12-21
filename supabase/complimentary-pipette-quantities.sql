DO $$
DECLARE
  updated_products integer;
BEGIN
  UPDATE public."Product" AS product
  SET "complimentaryProduct" = catalog.complimentary_product,
      "updatedAt" = NOW()
  FROM (VALUES
    ('Lot A', '100 PCS 3ML Dropper Pipettes'),
    ('Lot B', '100 PCS 3ML Dropper Pipettes'),
    ('Lot C', '200 PCS 3ML Dropper Pipettes'),
    ('Lot D', '300 PCS 3ML Dropper Pipettes'),
    ('Lot E', '300 PCS 3ML Dropper Pipettes'),
    ('Lot F', '400 PCS 3ML Dropper Pipettes'),
    ('Lot P1', '3000 PCS 3ML Dropper Pipettes'),
    ('Lot P2', '5000 PCS 3ML Dropper Pipettes'),
    ('Lot P3', '5000 PCS 3ML Dropper Pipettes')
  ) AS catalog(lot_number, complimentary_product)
  WHERE product."lotNumber" = catalog.lot_number;

  GET DIAGNOSTICS updated_products = ROW_COUNT;

  IF updated_products <> 9 THEN
    RAISE EXCEPTION
      'Expected to update 9 complimentary-pipette lots, updated % rows',
      updated_products;
  END IF;
END;
$$;

NOTIFY pgrst, 'reload schema';
