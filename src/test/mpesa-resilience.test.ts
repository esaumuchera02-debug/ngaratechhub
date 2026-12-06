import { afterEach, describe, expect, it, vi } from "vitest";
import { DarajaHttpError, getDarajaAccessToken, postDarajaJson } from "@/lib/mpesa.server";

const html403 = () => new Response("<html><body>Access Denied</body></html>", { status: 403, headers: { "content-type": "text/html" } });
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

let keyCounter = 0;
const tokenConfig = () => ({
  environment: "sandbox" as const,
  host: "https://daraja.test",
  consumerKey: `key-${++keyCounter}`,
  consumerSecret: "secret",
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Daraja access token", () => {
  it("retries a non-JSON 403 from the gateway and then succeeds", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValueOnce(html403()).mockResolvedValueOnce(json({ access_token: "tok", expires_in: "3599" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getDarajaAccessToken(tokenConfig())).resolves.toBe("tok");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry bad credentials (401)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue(json({ errorMessage: "Invalid credentials" }, 401));
    vi.stubGlobal("fetch", fetchMock);
    await expect(getDarajaAccessToken(tokenConfig())).rejects.toThrow("Invalid credentials");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("gives up after three attempts and reports the HTTP status", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockImplementation(async () => html403());
    vi.stubGlobal("fetch", fetchMock);
    const error = await getDarajaAccessToken(tokenConfig()).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(DarajaHttpError);
    expect((error as DarajaHttpError).status).toBe(403);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("reuses a cached token without calling Daraja again", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ access_token: "cached", expires_in: "3599" }));
    vi.stubGlobal("fetch", fetchMock);
    const config = tokenConfig();
    await getDarajaAccessToken(config);
    await getDarajaAccessToken(config);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("Daraja POST requests", () => {
  const config = { environment: "sandbox" as const, host: "https://daraja.test", consumerKey: "post-key" };

  it("retries once on a non-JSON 403 because the request never reached the M-PESA API", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValueOnce(html403()).mockResolvedValueOnce(json({ ResponseCode: "0", CheckoutRequestID: "ws_CO_1" }));
    vi.stubGlobal("fetch", fetchMock);
    const { result } = await postDarajaJson<{ CheckoutRequestID?: string }>(config, "tok", "/mpesa/stkpush/v1/processrequest", {}, "M-PESA STK Push");
    expect(result.CheckoutRequestID).toBe("ws_CO_1");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("never repeats a request that Daraja answered with JSON, to avoid a duplicate customer prompt", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockResolvedValue(json({ errorCode: "500.001.1001", errorMessage: "Unable to lock subscriber" }, 500));
    vi.stubGlobal("fetch", fetchMock);
    const { response, result } = await postDarajaJson<{ errorMessage?: string }>(config, "tok", "/mpesa/stkpush/v1/processrequest", {}, "M-PESA STK Push");
    expect(response.ok).toBe(false);
    expect(result.errorMessage).toBe("Unable to lock subscriber");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a non-JSON 403 only once", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi.fn().mockImplementation(async () => html403());
    vi.stubGlobal("fetch", fetchMock);
    await expect(postDarajaJson(config, "tok", "/mpesa/stkpush/v1/processrequest", {}, "M-PESA STK Push")).rejects.toBeInstanceOf(DarajaHttpError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
