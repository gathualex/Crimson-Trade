import { afterEach, describe, expect, it, vi } from "vitest";
import { normalizeCompanyName } from "../src/lib/brand";
import { complimentaryPipetteProducts, dropperPipetteImage, dropperPipetteLots, lotImages } from "../src/lib/catalog";
import { calculateOrderTotals } from "../src/lib/commerce";
import { isProductReviewSchemaMissing } from "../src/lib/product-reviews";
import { allowRequest } from "../src/lib/rate-limit";
import { getSafeRedirectPath } from "../src/lib/safe-redirect";
import { isStripePaymentsEnabled } from "../src/lib/payments/stripe";
import { translateSiteText } from "../src/lib/site-translations";

afterEach(() => vi.unstubAllEnvs());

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

describe("post-authentication redirect safety", () => {
  it("allows local paths but rejects external destinations", () => {
    expect(getSafeRedirectPath("/contact-us?product=lot-a")).toBe("/contact-us?product=lot-a");
    expect(getSafeRedirectPath("https://example.com")).toBe("/my-account");
    expect(getSafeRedirectPath("//example.com")).toBe("/my-account");
  });
});

describe("payment processing switch", () => {
  it("keeps payment collection disabled unless explicitly enabled", () => {
    vi.stubEnv("PAYMENT_PROCESSING_ENABLED", "");
    expect(isStripePaymentsEnabled()).toBe(false);
    vi.stubEnv("PAYMENT_PROCESSING_ENABLED", "true");
    expect(isStripePaymentsEnabled()).toBe(true);
  });
});

describe("product authenticity guide translations", () => {
  it("translates guide titles and safety notes", () => {
    expect(translateSiteText("A Comprehensive Guide to Identifying Fake Kirkland Minoxidil", "sw"))
      .toBe("Mwongozo Kamili wa Kutambua Kirkland Minoxidil Bandia");
    expect(translateSiteText("How to buy more safely", "ar"))
      .toBe("كيفية الشراء بأمان أكبر");
    expect(translateSiteText("The source article says some listings appear similar to genuine products and refers to older package designs. Listing photos and packaging differences are not reliable proof of contents or authenticity.", "ar"))
      .toContain("القوائم");
    expect(translateSiteText("Do not use a crystallization, smell, colour, or skin test to decide whether to apply a questionable product. Keep it in its original packaging and ask the seller, manufacturer, pharmacist, or local product-safety authority to advise you.", "sw"))
      .toContain("Usitumie");
  });
});

describe("dropper pipette lot images", () => {
  it("keeps each lot photo and provides the complimentary pipette photo separately", () => {
    const lots = ["Lot A", "Lot B", "Lot C", "Lot D", "Lot E", "Lot F", "Lot P1", "Lot P2", "Lot P3"];
    const originalLotImages: Record<string, string> = {
      "Lot A": "/images/shop/lot-a.png",
      "Lot B": "/images/shop/lot-b.png",
      "Lot C": "/images/shop/lot-c.png",
      "Lot D": "/images/shop/lot-d.png",
      "Lot E": "/images/shop/lot-e.png",
      "Lot F": "/images/shop/lot-f.png",
      "Lot P1": "/images/shop/lot-p1.png",
      "Lot P2": "/images/shop/lot-p2.png",
      "Lot P3": "/images/shop/lot-p3.png",
    };
    expect([...dropperPipetteLots]).toEqual(lots);
    for (const lot of lots) expect(lotImages[lot]).toBe(originalLotImages[lot]);
    expect(dropperPipetteImage).toBe("/images/shop/dropper-pipettes.jpeg");
    expect(lotImages["Lot H"]).toBe("/images/shop/lot-h.png");
    expect(complimentaryPipetteProducts).toEqual({
      "Lot A": "100 PCS 3ML Dropper Pipettes",
      "Lot B": "100 PCS 3ML Dropper Pipettes",
      "Lot C": "200 PCS 3ML Dropper Pipettes",
      "Lot D": "300 PCS 3ML Dropper Pipettes",
      "Lot E": "300 PCS 3ML Dropper Pipettes",
      "Lot F": "400 PCS 3ML Dropper Pipettes",
      "Lot P1": "3000 PCS 3ML Dropper Pipettes",
      "Lot P2": "5000 PCS 3ML Dropper Pipettes",
      "Lot P3": "5000 PCS 3ML Dropper Pipettes",
    });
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
