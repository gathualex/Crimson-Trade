import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { allowRequestMock, createUserMock, signInWithPasswordMock } = vi.hoisted(() => ({
  allowRequestMock: vi.fn(),
  createUserMock: vi.fn(),
  signInWithPasswordMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ auth: { admin: { createUser: createUserMock } } }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signInWithPassword: signInWithPasswordMock } }),
}));

vi.mock("@/lib/rate-limit", () => ({
  allowRequest: allowRequestMock,
}));

import { POST } from "../src/app/api/auth/register/route";

function registrationRequest() {
  return new Request("http://localhost/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.8" },
    body: JSON.stringify({
      name: "Wholesale Buyer",
      email: "Buyer@Example.com",
      company: "Example Store",
      phone: "555-0100",
      password: "a-secure-password",
    }),
  });
}

describe("customer account registration", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-test-key");
    vi.stubEnv("SUPABASE_SECRET_KEY", "server-only-test-key");
    allowRequestMock.mockResolvedValue(true);
    createUserMock.mockResolvedValue({ data: { user: { id: "supabase-user-id" } }, error: null });
    signInWithPasswordMock.mockResolvedValue({ error: null });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("creates a confirmed customer and signs them in without sending a verification email", async () => {
    const response = await POST(registrationRequest());

    expect(response.status).toBe(201);
    expect(createUserMock).toHaveBeenCalledWith({
      email: "buyer@example.com",
      password: "a-secure-password",
      email_confirm: true,
      user_metadata: {
        name: "Wholesale Buyer",
        company: "Example Store",
        phone: "555-0100",
      },
    });
    expect(signInWithPasswordMock).toHaveBeenCalledWith({
      email: "buyer@example.com",
      password: "a-secure-password",
    });
    expect(await response.json()).toEqual({
      message: "Account created. Redirecting to your account.",
    });
  });

  it("requires the server-only Supabase secret before creating accounts", async () => {
    vi.stubEnv("SUPABASE_SECRET_KEY", "");

    const response = await POST(registrationRequest());

    expect(response.status).toBe(503);
    expect(createUserMock).not.toHaveBeenCalled();
  });
});
