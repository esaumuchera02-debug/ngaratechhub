import { afterEach, describe, expect, it } from "vitest";
import { createOrderTrackingToken, createShopTrackingUrl, verifyOrderTrackingToken } from "@/lib/order-tracking";

const previousSecret = process.env["SUPABASE_SERVICE_ROLE_KEY"];

describe("private guest order tracking tokens", () => {
  afterEach(() => {
    if (previousSecret === undefined) delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
    else process.env["SUPABASE_SERVICE_ROLE_KEY"] = previousSecret;
  });

  it("creates a stable, signed token scoped to one shop order", () => {
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "test-only-secret-with-sufficient-entropy";
    const orderId = "123e4567-e89b-42d3-a456-426614174001";
    const first = createOrderTrackingToken(orderId, "shop");
    const second = createOrderTrackingToken(orderId, "shop");

    expect(first).toBe(second);
    expect(verifyOrderTrackingToken(first, "shop")).toBe(orderId);
    expect(verifyOrderTrackingToken(first, "print")).toBeNull();
    expect(createShopTrackingUrl(orderId)).toContain(`/track/${first}`);
  });

  it("rejects modified and malformed tracking tokens", () => {
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = "test-only-secret-with-sufficient-entropy";
    const token = createOrderTrackingToken("123e4567-e89b-42d3-a456-426614174001", "shop");
    expect(verifyOrderTrackingToken(`${token}x`, "shop")).toBeNull();
    expect(verifyOrderTrackingToken("not-a-token", "shop")).toBeNull();
  });
});
