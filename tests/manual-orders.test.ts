import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  allowRequest: vi.fn(),
  auth: vi.fn(),
  createAdminClient: vi.fn(),
  stripeClient: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/rate-limit", () => ({ allowRequest: mocks.allowRequest }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: mocks.createAdminClient }));
vi.mock("@/lib/payments/stripe", () => ({
  isStripePaymentsEnabled: () => false,
  stripeClient: mocks.stripeClient,
}));

import { POST as submitOrder } from "../src/app/api/checkout/route";

const orderRequest = new Request("http://localhost/api/checkout", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    email: "customer@example.com",
    items: [{ slug: "lot-a", quantity: 2 }],
    billingAddress: {
      name: "Customer Name",
      line1: "12 Main Street",
      city: "Austin",
      postalCode: "78701",
      country: "US",
    },
    shippingAddress: {
      name: "Customer Name",
      line1: "12 Main Street",
      city: "Austin",
      postalCode: "78701",
      country: "US",
    },
  }),
});

describe("manual order submission", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "test-server-key");
    vi.stubEnv("PAYMENT_PROVIDER", "");
    vi.stubEnv("PAYMENT_SECRET_KEY", "");
    mocks.allowRequest.mockResolvedValue(true);
    mocks.auth.mockResolvedValue({
      user: { id: "customer-id", email: "customer@example.com" },
    });
    mocks.stripeClient.mockReturnValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("records a pending order without requiring shipping pricing or collecting payment", async () => {
    const product = {
      id: "product-id",
      slug: "lot-a",
      name: "Wholesale Lot A",
      lotNumber: "Lot A",
      price: 25,
      verifiedInventory: true,
      restrictedCountries: [],
    };
    const settingsQuery = {
      select: () => settingsQuery,
      eq: () => settingsQuery,
      maybeSingle: vi.fn().mockResolvedValue({ data: { currency: "USD", taxRate: 0 }, error: null }),
    };
    let productFilters = 0;
    const productQuery = {
      select: () => productQuery,
      in: () => productQuery,
      eq: () => {
        productFilters += 1;
        return productFilters === 2
          ? Promise.resolve({ data: [product], error: null })
          : productQuery;
      },
    };
    const inventoryQuery = {
      select: () => inventoryQuery,
      in: vi.fn().mockResolvedValue({
        data: [{ productId: "product-id", quantity: 10, reserved: 0 }],
        error: null,
      }),
    };
    const rpc = vi.fn().mockResolvedValue({ data: "order-id", error: null });
    mocks.createAdminClient.mockReturnValue({
      from: (table: string) => {
        if (table === "WebsiteSettings") return settingsQuery;
        if (table === "Product") return productQuery;
        if (table === "Inventory") return inventoryQuery;
        throw new Error(`Unexpected table: ${table}`);
      },
      rpc,
    });

    const response = await submitOrder(orderRequest);
    const body = await response.json() as { orderNumber?: string; placed?: boolean; paymentPending?: boolean };

    expect(response.status).toBe(201);
    expect(body).toMatchObject({ placed: true, paymentPending: true });
    expect(body.orderNumber).toMatch(/^CT-/);
    expect(rpc).toHaveBeenCalledWith("create_manual_order", {
      p_order: expect.objectContaining({
        userId: "customer-id",
        shipping: 0,
        payment: expect.objectContaining({ provider: "manual", amount: 50 }),
      }),
    });
  });

});
