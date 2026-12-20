import { describe, expect, it } from "vitest";
import { normalizeCompanyName } from "../src/lib/brand";
import { calculateOrderTotals } from "../src/lib/commerce";
import { isProductReviewSchemaMissing } from "../src/lib/product-reviews";
import { allowRequest } from "../src/lib/rate-limit";

describe("product review schema detection", () => {
  it("recognizes missing relations reported by PostgREST and PostgreSQL", () => {
    expect(isProductReviewSchemaMissing({ code: "PGRST205" })).toBe(true);
    expect(isProductReviewSchemaMissing({ code: "42P01" })).toBe(true);
    expect(isProductReviewSchemaMissing({ code: "PGRST204" })).toBe(false);
    expect(isProductReviewSchemaMissing(null)).toBe(false);
  });
});

describe("website brand normalization", () => {
  it("uses the new brand for missing or legacy values and keeps custom names", () => {
    expect(normalizeCompanyName(undefined)).toBe("CrimsonTrendz");
    expect(normalizeCompanyName("Crimson Trade")).toBe("CrimsonTrendz");
    expect(normalizeCompanyName("  Crimson Trade  ")).toBe("CrimsonTrendz");
    expect(normalizeCompanyName("Custom Wholesale Co")).toBe("Custom Wholesale Co");
  });
});

describe("server order totals", () => {
  it("calculates integer-cent subtotal, tax and shipping", () => {
    expect(calculateOrderTotals([{ unitPriceCents: 1299, quantity: 2, verifiedInventory: true, availableQuantity: 4 }], 0.1, 500)).toEqual({ subtotalCents: 2598, taxCents: 260, shippingCents: 500, totalCents: 3358 });
  });
  it("rejects sample catalog entries without an approved price", () => {
    expect(() => calculateOrderTotals([{ unitPriceCents: null, quantity: 1, verifiedInventory: false, availableQuantity: 0 }], 0, 0)).toThrow("A verified price is required before checkout.");
  });
  it("rejects quantities that exceed confirmed inventory", () => {
    expect(() => calculateOrderTotals([{ unitPriceCents: 1000, quantity: 3, verifiedInventory: true, availableQuantity: 2 }], 0, 0)).toThrow("Inventory must be confirmed before checkout.");
  });
  it("rejects fractional or negative quantities", () => {
    expect(() => calculateOrderTotals([{ unitPriceCents: 1000, quantity: 1.5, verifiedInventory: true, availableQuantity: 4 }], 0, 0)).toThrow("Quantity must be a positive whole number.");
  });
  it("applies a per-key request limit and reopens after the window", async () => {
    const key=`test-${crypto.randomUUID()}`;
    expect(await allowRequest(key,2,1000,1000)).toBe(true);
    expect(await allowRequest(key,2,1000,1001)).toBe(true);
    expect(await allowRequest(key,2,1000,1002)).toBe(false);
    expect(await allowRequest(key,2,1000,2001)).toBe(true);
  });
});
