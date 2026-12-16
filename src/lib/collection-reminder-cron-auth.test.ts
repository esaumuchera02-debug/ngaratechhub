import { describe, expect, it } from "vitest";
import { authenticateCollectionReminderRequest } from "./collection-reminder-cron-auth";

describe("authenticateCollectionReminderRequest", () => {
  const secret = "test-collection-reminder-secret";

  it("accepts the configured bearer secret", async () => {
    const request = new Request("https://example.test/api/cron/collection-reminders", {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
    });

    await expect(authenticateCollectionReminderRequest(request, secret)).resolves.toBeNull();
  });

  it("rejects an incorrect bearer secret", async () => {
    const request = new Request("https://example.test/api/cron/collection-reminders", {
      method: "POST",
      headers: { authorization: "Bearer wrong-secret" },
    });

    const response = await authenticateCollectionReminderRequest(request, secret);
    expect(response?.status).toBe(401);
  });

  it("fails closed when the server secret is missing", async () => {
    const request = new Request("https://example.test/api/cron/collection-reminders", {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
    });

    const response = await authenticateCollectionReminderRequest(request, undefined);
    expect(response?.status).toBe(500);
  });

  it("rejects missing or malformed authorization headers", async () => {
    const request = new Request("https://example.test/api/cron/collection-reminders", {
      method: "POST",
      headers: { authorization: "Basic abc" },
    });

    const response = await authenticateCollectionReminderRequest(request, secret);
    expect(response?.status).toBe(401);
  });
});
