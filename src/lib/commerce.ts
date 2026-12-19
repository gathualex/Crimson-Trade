export type PricedLine = { unitPriceCents: number | null; quantity: number; verifiedInventory: boolean; availableQuantity: number };
export type QuoteTotals = { subtotalCents: number; taxCents: number; shippingCents: number; totalCents: number };

/** Server-side order guard. Sample entries have no approved price or inventory. */
export function calculateOrderTotals(lines: PricedLine[], taxRate: number, shippingCents: number): QuoteTotals {
  if (lines.length === 0) throw new Error("An order must contain at least one item.");
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 1) throw new Error("Tax rate must be between 0 and 1.");
  if (!Number.isSafeInteger(shippingCents) || shippingCents < 0) throw new Error("Shipping must be a non-negative amount in cents.");
  const subtotalCents = lines.reduce((sum, line) => {
    if (!Number.isInteger(line.quantity) || line.quantity < 1) throw new Error("Quantity must be a positive whole number.");
    if (line.unitPriceCents === null || !Number.isSafeInteger(line.unitPriceCents) || line.unitPriceCents <= 0) throw new Error("A verified price is required before checkout.");
    if (!line.verifiedInventory || line.availableQuantity < line.quantity) throw new Error("Inventory must be confirmed before checkout.");
    return sum + line.unitPriceCents * line.quantity;
  }, 0);
  if (!Number.isSafeInteger(subtotalCents)) throw new Error("Order total exceeds supported limits.");
  const taxCents = Math.round(subtotalCents * taxRate);
  return { subtotalCents, taxCents, shippingCents, totalCents: subtotalCents + taxCents + shippingCents };
}
