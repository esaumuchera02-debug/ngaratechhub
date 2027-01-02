import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MpesaStkCheckout } from "@/components/site/MpesaStkCheckout";
import { CartProvider, type CartItem } from "@/lib/cart";

const mocks = vi.hoisted(() => ({ initiate: vi.fn(), retry: vi.fn(), status: vi.fn(), sendCode: vi.fn(), verifyCode: vi.fn(), signedIn: true }));
vi.mock("@/lib/mpesa.functions", () => ({
  initiateMpesaCheckout: mocks.initiate,
  retryMpesaOrderPayment: mocks.retry,
  getMpesaOrderStatus: mocks.status,
  sendCheckoutEmailCode: mocks.sendCode,
  verifyCheckoutEmailCode: mocks.verifyCode,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: {
    getSession: async () => ({ data: { session: mocks.signedIn ? { access_token: "test-session" } : null } }),
    onAuthStateChange: (callback: (event: string, session: unknown) => void) => {
      callback(mocks.signedIn ? "SIGNED_IN" : "SIGNED_OUT", mocks.signedIn ? { access_token: "test-session" } : null);
      return { data: { subscription: { unsubscribe: () => {} } } };
    },
  } },
}));

const items: CartItem[] = [{
  id: "123e4567-e89b-42d3-a456-426614174000",
  name: "USB-C cable",
  price: 600,
  qty: 1,
}];

const checkoutResult = {
  orderId: "123e4567-e89b-42d3-a456-426614174001",
  checkoutRequestId: "ws_CO_TEST_123",
  amountKes: 600,
  deliveryFeeKes: 0,
  distanceKm: null,
  retryToken: "secure-retry-token-for-test",
};

function mobileSavings() {
  const summary = screen.getByText("Your first-order savings & rewards");
  const details = summary.closest("details");
  if (!details) throw new Error("Mobile savings dropdown was not rendered");
  return within(details);
}

async function startPayment() {
  render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Test Customer" } });
  fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
  fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
  fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ }));
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Email me a verification code" })); await Promise.resolve(); });
  fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify" })); await Promise.resolve(); });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Pay KES 570 via M-PESA STK" })); await Promise.resolve(); });
  expect(mocks.sendCode).toHaveBeenCalledWith({
    data: { email: "test@example.com", phone: "0712345678", sessionId: "123e4567-e89b-42d3-a456-426614174002" },
  });
  expect(mocks.verifyCode).toHaveBeenCalledWith({
    data: { email: "test@example.com", phone: "0712345678", sessionId: "123e4567-e89b-42d3-a456-426614174002", code: "123456", },
  });
  expect(mocks.initiate).toHaveBeenCalledWith(
    expect.objectContaining({
      data: expect.objectContaining({
        customerName: "Test Customer",
        customerEmail: "test@example.com",
        privacyTermsAccepted: true,
        ageGuardianConfirmed: true,
        requestShopFirstOrderDiscount: true,
        verificationToken: "verified-token-for-test",
        sessionId: "123e4567-e89b-42d3-a456-426614174002",
        phone: "0712345678",
        pointsToRedeem: 0,
        items: [{ id: items[0]!.id, qty: 1, phoneModel: "", colour: "" }],
        fulfilmentMethod: "pickup",
        deliveryAddress: "",
      }),
    }),
  );
}

beforeEach(() => {
  mocks.signedIn = true;
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.sessionStorage.setItem("nth-checkout-session", "123e4567-e89b-42d3-a456-426614174002");
  mocks.initiate.mockReset().mockResolvedValue(checkoutResult);
  mocks.retry.mockReset().mockResolvedValue({ ...checkoutResult, checkoutRequestId: "ws_CO_RETRY_456" });
  mocks.sendCode.mockReset().mockResolvedValue({ sent: true });
  mocks.verifyCode.mockReset().mockResolvedValue({ verificationToken: "verified-token-for-test", firstOrderDiscountEligible: true, firstPrintOrderDiscountEligible: true });
  mocks.status.mockReset();
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("mixed printing and shop carts", () => {
  it("shows both independent savings and verifies both with one code on a mixed cart", async () => {
    const mixedItems: CartItem[] = [
      { id: "svc-flyers-mixed-offer", name: "Flyers", price: 1000, qty: 1, printOrder: { serviceKey: "Posters & Flyers", state: { selected: {}, quantity: 100 } as any } },
      { id: "123e4567-e89b-42d3-a456-426614174098", name: "Phone case", price: 600, qty: 1 },
    ];
    render(<CartProvider><MpesaStkCheckout items={mixedItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Mixed Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "mixed@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ })).toBeInTheDocument();
    expect(mobileSavings().getByRole("checkbox", { name: /Claim 10% off printing/ })).toBeInTheDocument();
    fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ }));
    fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 10% off printing/ }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Email me a verification code" })); await Promise.resolve(); });
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify" })); await Promise.resolve(); });
    expect(mocks.verifyCode).toHaveBeenCalledWith({ data: { email: "mixed@example.com", phone: "0712345678", sessionId: "123e4567-e89b-42d3-a456-426614174002", code: "123456" } });
    expect(screen.getByText("First online print order discount (10%)")).toBeInTheDocument();
    expect(screen.getByText("Estimated first-order shop discount (5%)")).toBeInTheDocument();
  });

  it("allows priced flyers and a phone case to use the same online checkout", () => {
    const mixedItems: CartItem[] = [
      {
        id: "svc-flyers-test",
        name: "Flyers",
        price: 500,
        qty: 1,
        printOrder: { serviceKey: "Posters & Flyers", state: { selected: {}, quantity: 100 } as any },
      },
      {
        id: "123e4567-e89b-42d3-a456-426614174099",
        name: "Phone case",
        price: 450,
        qty: 1,
      },
    ];
    render(<CartProvider><MpesaStkCheckout items={mixedItems} /></CartProvider>);
    expect(screen.getByRole("heading", { name: "Order online · Pay with M-PESA" })).toBeInTheDocument();
    expect(screen.queryByText(/Please separate printing and accessories/i)).not.toBeInTheDocument();
  });
});

describe("first online print order incentive at M-PESA checkout", () => {
  const printItems: CartItem[] = [{
    id: "svc-flyers-discount-test",
    name: "Posters & Flyers",
    price: 1000,
    qty: 1,
    printOrder: { serviceKey: "Posters & Flyers", state: { selected: {}, quantity: 100 } as any },
  }];

  it("shows the first-time offer and keeps the discount pending until email and phone are verified", () => {
    render(<CartProvider><MpesaStkCheckout items={printItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Print Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "print@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(mobileSavings().getByText("Your first-order savings")).toBeInTheDocument();
    expect(mobileSavings().getByRole("checkbox", { name: /Claim 10% off printing/ })).toBeInTheDocument();
    expect(mobileSavings().getByText("Use my Ngara Rewards points")).toBeInTheDocument();
    expect(screen.queryByText("−KES 100")).not.toBeInTheDocument();
  });

  it("applies the eligible 10% first-print estimate after verified email and phone eligibility", async () => {
    render(<CartProvider><MpesaStkCheckout items={printItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Print Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "print@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    await act(async () => { fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 10% off printing/ }));
    fireEvent.click(screen.getByRole("button", { name: "Email me a verification code" })); await Promise.resolve(); });
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify" })); await Promise.resolve(); });
    expect(screen.getByText("First online print order discount (10%)")).toBeInTheDocument();
    expect(screen.getByText("−KES 100")).toBeInTheDocument();
    const payButton = screen.getByRole("button", { name: "Pay KES 900 via M-PESA STK" });
    expect(payButton).toBeEnabled();
    await act(async () => { fireEvent.click(payButton); await Promise.resolve(); });
    expect(mocks.initiate).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        requestPrintFirstOrderDiscount: true,
        verificationToken: "verified-token-for-test",
        phone: "0712345678",
      }),
    }));
  });

  it("does not offer the first-print discount when this email or phone already has a paid online print order", async () => {
    mocks.verifyCode.mockResolvedValueOnce({
      verificationToken: "verified-token-for-test",
      firstOrderDiscountEligible: true,
      firstPrintOrderDiscountEligible: false,
    });
    render(<CartProvider><MpesaStkCheckout items={printItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Returning Print Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "returning@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    await act(async () => { fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 10% off printing/ }));
    fireEvent.click(screen.getByRole("button", { name: "Email me a verification code" })); await Promise.resolve(); });
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify" })); await Promise.resolve(); });
    expect(mobileSavings().getByText(/already used the first online print order offer/i)).toBeInTheDocument();
    expect(screen.queryByText("−KES 100")).not.toBeInTheDocument();
  });
});

describe("discount and rewards verification separation", () => {
  it("keeps selected discounts when the M-PESA phone number changes and requires fresh verification", async () => {
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Phone Change Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "phone-change@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    const offer = mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ });
    fireEvent.click(offer);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Email me a verification code" })); await Promise.resolve(); });
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify" })); await Promise.resolve(); });
    expect(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ })).toBeChecked();
    expect(screen.getByRole("button", { name: "Change delivery details" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Change contact details" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0711111111" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ })).toBeChecked();
    expect(screen.queryByLabelText("Email verification code")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Email me a verification code" })).toBeEnabled();
    expect(screen.queryByText("−KES 30")).not.toBeInTheDocument();
  });

  it("keeps selected discounts when the invoice email is edited but clears the old verification", async () => {
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Email Change Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "old@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Email me a verification code" })); await Promise.resolve(); });
    fireEvent.change(screen.getByLabelText("Email verification code"), { target: { value: "123456" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Verify" })); await Promise.resolve(); });
    fireEvent.click(screen.getByRole("button", { name: "Change contact details" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "new@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ })).toBeChecked();
    expect(screen.queryByLabelText("Email verification code")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Email me a verification code" })).toBeEnabled();
  });

  it("blocks guest email requests while allowing checkout without discounts", async () => {
    mocks.signedIn = false;
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Guest Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "guest@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ }));
    expect(screen.getByRole("button", { name: "Email me a verification code" })).toBeDisabled();
    expect(mocks.sendCode).not.toHaveBeenCalled();
    fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Claim 5% off phone accessories/ }));
    expect(screen.getByRole("button", { name: "Pay KES 600 via M-PESA STK" })).toBeEnabled();
  });
  it("keeps the email OTP prompt hidden when only rewards redemption is selected", () => {
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Rewards Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "rewards@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    fireEvent.click(mobileSavings().getByRole("checkbox", { name: /Use my Ngara Rewards points/ }));
    expect(screen.queryByText("Verify your email to claim your discounts")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Email me a verification code" })).not.toBeInTheDocument();
  });
});

describe("M-PESA checkout progress", () => {
  it("keeps the three checkout stages in the same order as their section labels", () => {
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    const progress = screen.getByRole("list", { name: "Checkout progress" });
    const stages = within(progress).getAllByRole("listitem");
    expect(stages).toHaveLength(3);
    expect(within(stages[0]!).getByText("1")).toBeInTheDocument();
    expect(within(stages[0]!).getByText("Contact")).toBeInTheDocument();
    expect(within(stages[1]!).getByText("2")).toBeInTheDocument();
    expect(within(stages[1]!).getByText("Delivery")).toBeInTheDocument();
    expect(within(stages[2]!).getByText("3")).toBeInTheDocument();
    expect(within(stages[2]!).getByText("Pay")).toBeInTheDocument();
    expect(screen.getByText("Contact information")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Order online · Pay with M-PESA" })).toBeInTheDocument();
  });
});

describe("M-PESA checkout status feedback", () => {
  it("includes the selected estate delivery fee in the STK amount", async () => {
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Delivery Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "delivery@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: /Rider delivery Area-based rates/ }));
    fireEvent.change(screen.getByLabelText("Area / zone *"), { target: { value: "westlands" } });
    fireEvent.change(screen.getByLabelText("Specific place / apartment *"), { target: { value: "Apt 4, Jade Residency" } });
    fireEvent.change(screen.getByLabelText("Extra directions (optional)"), { target: { value: "Opposite MP Shah Hospital" } });
    expect(screen.getByText(/Delivery to Westlands · 5 km: KES 220/)).toBeInTheDocument();
    expect(screen.getByText(/standard delivery fee applies to destinations beyond 10 km or outside Nairobi/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(screen.getByText("KES 220")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay KES 820 via M-PESA STK" })).toBeEnabled();
    expect(screen.getByText(/By completing your payment, you agree to our/)).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Pay KES 820 via M-PESA STK" })); await Promise.resolve(); });
    expect(mocks.initiate).toHaveBeenCalledWith({
      data: {
        customerName: "Delivery Customer",
        customerEmail: "delivery@example.com",
        privacyTermsAccepted: true,
        ageGuardianConfirmed: true,
        etimsRequested: false,
        requestShopFirstOrderDiscount: false,
        requestPrintFirstOrderDiscount: false,
        pointsToRedeem: 0,
        phone: "0712345678",
        items: [{ id: items[0]!.id, qty: 1, phoneModel: "", colour: "" }],
        fulfilmentMethod: "delivery",
        deliveryZone: "westlands",
        deliveryMethod: "doorstep_rider",
        deliveryAddress: "Specific place: Apt 4, Jade Residency; Extra directions: Opposite MP Shah Hospital",
      },
    });
  });

  it("shows free delivery for a KES 3,000 mixed printing and accessories order within 10 km", async () => {
    const mixedItems: CartItem[] = [
      { id: "svc-flyers-free-delivery", name: "Flyers", price: 2500, qty: 1,
        printOrder: { serviceKey: "Posters & Flyers", state: { selected: {}, quantity: 100 } as any } },
      { id: "123e4567-e89b-42d3-a456-426614174098", name: "Phone case", price: 500, qty: 1 },
    ];
    render(<CartProvider><MpesaStkCheckout items={mixedItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Eligible Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "eligible@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: /Rider delivery Area-based rates/ }));
    fireEvent.change(screen.getByLabelText("Area / zone *"), { target: { value: "westlands" } });
    fireEvent.change(screen.getByLabelText("Specific place / apartment *"), { target: { value: "Westlands apartment" } });
    expect(screen.getByText(/You've unlocked free Nairobi delivery!/)).toBeInTheDocument();
    expect(screen.getByText(/No delivery fee will be charged/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(screen.getByText("FREE (over KES 3,000 · within 10 km)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay KES 3,000 via M-PESA STK" })).toBeEnabled();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Pay KES 3,000 via M-PESA STK" })); await Promise.resolve(); });
    expect(mocks.initiate).toHaveBeenCalledWith({ data: expect.objectContaining({
      fulfilmentMethod: "delivery", deliveryZone: "westlands",
    }) });
  });

  it("keeps standard delivery fees for a KES 3,000 order beyond 10 km", async () => {
    const mixedItems: CartItem[] = [
      { id: "svc-flyers-far-delivery", name: "Flyers", price: 2500, qty: 1,
        printOrder: { serviceKey: "Posters & Flyers", state: { selected: {}, quantity: 100 } as any } },
      { id: "123e4567-e89b-42d3-a456-426614174097", name: "Phone case", price: 500, qty: 1 },
    ];
    render(<CartProvider><MpesaStkCheckout items={mixedItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Far Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "far@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: /Rider delivery Area-based rates/ }));
    fireEvent.change(screen.getByLabelText("Area / zone *"), { target: { value: "roysambu" } });
    fireEvent.change(screen.getByLabelText("Specific place / apartment *"), { target: { value: "Roysambu apartment" } });
    expect(screen.queryByText(/You've unlocked free Nairobi delivery!/)).not.toBeInTheDocument();
    expect(screen.getByText(/Delivery to Roysambu · 12 km: KES 465/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(screen.getByText("KES 465")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay KES 3,465 via M-PESA STK" })).toBeEnabled();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Pay KES 3,465 via M-PESA STK" })); await Promise.resolve(); });
    expect(mocks.initiate).toHaveBeenCalledWith({ data: expect.objectContaining({
      fulfilmentMethod: "delivery", deliveryZone: "roysambu",
    }) });
  });

  it("collects matatu stage and SACCO details and charges a flat KES 200 without free-delivery waiver", async () => {
    const parcelItems: CartItem[] = [
      { id: "svc-parcel-flyers", name: "Flyers", price: 2500, qty: 1,
        printOrder: { serviceKey: "Posters & Flyers", state: { selected: {}, quantity: 100 } as any } },
      { id: "123e4567-e89b-42d3-a456-426614174096", name: "Phone case", price: 500, qty: 1 },
    ];
    render(<CartProvider><MpesaStkCheckout items={parcelItems} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Parcel Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "parcel@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: /Rider delivery Area-based rates/ }));
    fireEvent.change(screen.getByLabelText("Area / zone *"), { target: { value: "ruiru" } });
    fireEvent.click(screen.getByRole("button", { name: /Matatu Stage Parcel/ }));
    fireEvent.change(screen.getByLabelText("Destination town / stage *"), { target: { value: "Ruiru Town — Super Metro Stage" } });
    fireEvent.change(screen.getByLabelText("Preferred SACCO / matatu service *"), { target: { value: "Super Metro" } });
    expect(screen.getByText(/Matatu Stage Parcel: KES 200/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(screen.getByRole("button", { name: "Pay KES 3,200 via M-PESA STK" })).toBeEnabled();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Pay KES 3,200 via M-PESA STK" })); await Promise.resolve(); });
    expect(mocks.initiate).toHaveBeenCalledWith({ data: expect.objectContaining({
      fulfilmentMethod: "delivery", deliveryZone: "ruiru", deliveryMethod: "matatu_parcel",
      parcelDestination: "Ruiru Town — Super Metro Stage", parcelService: "Super Metro",
    }) });
  });

  it("collects a destination town and parcel office for outside-Nairobi delivery", async () => {
    render(<CartProvider><MpesaStkCheckout items={items} /></CartProvider>);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Upcountry Customer" } });
    fireEvent.change(screen.getByLabelText(/Email address/), { target: { value: "upcountry@example.com" } });
    fireEvent.change(screen.getByLabelText("M-PESA phone number"), { target: { value: "0712345678" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to delivery" }));
    fireEvent.click(screen.getByRole("button", { name: /Rider delivery Area-based rates/ }));
    fireEvent.change(screen.getByLabelText("Area / zone *"), { target: { value: "outside-nairobi" } });
    expect(screen.getByText(/Upcountry courier routes keep their standard calculated fee/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Specific place / apartment *")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue to payment" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Destination town / city *"), { target: { value: "Eldoret" } });
    fireEvent.change(screen.getByLabelText("Preferred courier / parcel office *"), { target: { value: "Fargo Courier — Eldoret office" } });
    fireEvent.click(screen.getByRole("button", { name: "Continue to payment" }));
    expect(screen.getByText(/Destination: Eldoret · Parcel office: Fargo Courier — Eldoret office/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pay KES 1,000 via M-PESA STK" })).toBeEnabled();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Pay KES 1,000 via M-PESA STK" })); await Promise.resolve(); });
    expect(mocks.initiate).toHaveBeenCalledWith({ data: expect.objectContaining({
      fulfilmentMethod: "delivery", deliveryZone: "outside-nairobi", deliveryTown: "Eldoret",
      deliveryCourier: "Fargo Courier — Eldoret office", deliveryAddress: "",
    }) });
  });

  it("automatically checks the matching CheckoutRequestID and shows a verified payment", async () => {
    mocks.status.mockResolvedValue({ status: "paid", amountKes: 600 });
    await startPayment();

    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });

    expect(mocks.status).toHaveBeenCalledWith({
      data: { orderId: checkoutResult.orderId, checkoutRequestId: checkoutResult.checkoutRequestId, retryToken: checkoutResult.retryToken },
    });
    expect(screen.getByText("Payment confirmed by Safaricom. Thank you — your order is paid.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear paid cart" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Track Order in My Account" })).toHaveAttribute("href", "/account");
    expect(screen.getByText(/You’re signed in|You're signed in/)).toBeInTheDocument();
  });

  it("shows cancellation feedback and stops automatic checks", async () => {
    mocks.status.mockResolvedValue({ status: "cancelled", amountKes: 600 });
    await startPayment();

    await act(async () => { await vi.advanceTimersByTimeAsync(9000); });

    expect(mocks.status).toHaveBeenCalledTimes(1);
    expect(screen.getByText("M-PESA prompt was cancelled on your phone. No funds were deducted.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry M-PESA prompt" })).toBeInTheDocument();
  });

  it("shows failed payment feedback without claiming payment", async () => {
    mocks.status.mockResolvedValue({ status: "payment_failed", amountKes: 600 });
    await startPayment();

    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });

    expect(screen.getByText("The payment was not completed. You can send a fresh M-PESA prompt.")).toBeInTheDocument();
    expect(screen.queryByText(/Payment confirmed/)).not.toBeInTheDocument();
  });

  it("retries a cancelled payment using the session token and original checkout number", async () => {
    mocks.status.mockResolvedValue({ status: "cancelled", amountKes: 600, resultCode: 1032 });
    await startPayment();
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(screen.getByText((_, element) =>
      element?.tagName === "P" &&
      element.textContent?.includes("only to the original checkout number: 254712345678")
    )).toBeInTheDocument();
    expect(screen.queryByLabelText("M-PESA phone number")).not.toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Retry M-PESA prompt" })); await Promise.resolve(); });
    expect(mocks.retry).toHaveBeenCalledWith({ data: {
      orderId: checkoutResult.orderId, retryToken: "secure-retry-token-for-test",
    } });
    expect(screen.getByText("Fresh M-PESA prompt sent. Check your phone and enter your PIN to approve.")).toBeInTheDocument();
  });

  it("shows the SIM-unlocked instruction after an STK timeout", async () => {
    mocks.status.mockResolvedValue({ status: "payment_failed", amountKes: 600, resultCode: 1037 });
    await startPayment();
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(screen.getByText(/prompt timed out before your PIN was entered/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send fresh prompt" })).toBeInTheDocument();
  });

  it("stops automatic polling after 60 seconds while leaving a manual check available", async () => {
    mocks.status.mockResolvedValue({ status: "pending_payment", amountKes: 600 });
    await startPayment();

    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });

    expect(mocks.status).toHaveBeenCalledTimes(20);
    expect(screen.getByText(/Safaricom has not confirmed the payment yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check payment status" })).toBeEnabled();
  });
});
