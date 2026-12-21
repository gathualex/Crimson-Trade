import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  allowRequest: vi.fn(),
  auth: vi.fn(),
  createClient: vi.fn(),
  notifyAdministratorOfInquiry: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/rate-limit", () => ({ allowRequest: mocks.allowRequest }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/lib/email/notifications", () => ({
  notifyAdministratorOfInquiry: mocks.notifyAdministratorOfInquiry,
}));

import { POST as submitInquiry } from "../src/app/api/inquiries/route";
import { POST as submitReview } from "../src/app/api/reviews/route";

const customerSession = {
  user: { id: "customer-id", email: "customer@example.com", name: "Customer", role: "CUSTOMER" as const },
};

function request(path: string, body: unknown) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost" },
    body: JSON.stringify(body),
  });
}

describe("inquiry access", () => {
  beforeEach(() => {
    mocks.allowRequest.mockResolvedValue(true);
    mocks.auth.mockResolvedValue(customerSession);
    mocks.notifyAdministratorOfInquiry.mockResolvedValue(undefined);
  });

  afterEach(() => vi.clearAllMocks());

  it("requires a signed-in account before accepting an inquiry", async () => {
    mocks.auth.mockResolvedValue(null);

    const response = await submitInquiry(request("/api/inquiries", {}));

    expect(response.status).toBe(401);
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("links an inquiry to the signed-in customer and account email", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    mocks.createClient.mockResolvedValue({ from: () => ({ insert }) });

    const response = await submitInquiry(request("/api/inquiries", {
      type: "General question",
      name: "Different Name",
      email: "someone-else@example.com",
      message: "I would like details about wholesale availability.",
      privacyConsent: true,
    }));

    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({
      name: "Customer",
      email: "customer@example.com",
      userId: "customer-id",
    }));
  });
});

describe("review purchase eligibility", () => {
  beforeEach(() => {
    mocks.allowRequest.mockResolvedValue(true);
    mocks.auth.mockResolvedValue(customerSession);
  });

  afterEach(() => vi.clearAllMocks());

  it("rejects reviews when the customer has no confirmed orders", async () => {
    const productQuery = {
      select: () => productQuery,
      eq: () => productQuery,
      maybeSingle: vi.fn().mockResolvedValue({ data: { id: "product-id" }, error: null }),
    };
    const orderQuery = {
      select: () => orderQuery,
      eq: () => orderQuery,
      in: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    const from = vi.fn((table: string) => table === "Product" ? productQuery : orderQuery);
    mocks.createClient.mockResolvedValue({ from });

    const response = await submitReview(request("/api/reviews", {
      productId: "product-id",
      rating: 5,
      title: "Great product",
      body: "This product worked well for my needs.",
    }));

    expect(response.status).toBe(403);
    expect(from).toHaveBeenCalledTimes(2);
    expect(from).not.toHaveBeenCalledWith("ProductReview");
  });
});
