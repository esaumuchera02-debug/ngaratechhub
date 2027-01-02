import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Smartphone, CircleCheck, Store, Truck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { initiateMpesaCheckout, retryMpesaOrderPayment, getMpesaOrderStatus, sendCheckoutEmailCode, verifyCheckoutEmailCode, authorizeLoyaltyRedemption } from "@/lib/mpesa.functions";
import type { CartItem } from "@/lib/cart";
import { formatKES } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import { DELIVERY_AREAS, calculateDeliveryFee, getDeliveryArea, qualifiesForFreeNairobiDelivery, MATATU_PARCEL_DELIVERY_FEE_KES } from "@/lib/delivery-rates";
import { supabase } from "@/integrations/supabase/client";
import { onlinePrintingDiscountForCart } from "@/lib/online-printing-offer";

type CheckoutState = { orderId: string; checkoutRequestId: string; retryToken: string; amountKes: number; deliveryFeeKes: number; deliveryFeeWaived: boolean; discountKes: number; onlinePrintingDiscountKes: number; loyaltyPointsRedeemed: number; distanceKm: number | null; phone: string } | null;
type PaymentState = "idle" | "pending" | "paid" | "failed" | "cancelled";
type Fulfilment = "pickup" | "delivery";
type DeliveryMethod = "doorstep_rider" | "matatu_parcel";

const POLL_INTERVAL_MS = 3000;
const MAX_POLLS = 20;
const PRODUCT_UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/i;
const cartProductId = (item: CartItem) => item.productId ?? item.id.match(PRODUCT_UUID)?.[0] ?? null;

export function MpesaStkCheckout({ items, initialDeliveryZone = "" }: { items: CartItem[]; initialDeliveryZone?: string }) {
  const { clear } = useCart();
  const sendEmailCode = useServerFn(sendCheckoutEmailCode);
  const verifyEmailCode = useServerFn(verifyCheckoutEmailCode);
  const [checkoutStep, setCheckoutStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [checkoutSessionId, setCheckoutSessionId] = useState("");
  // Discounts are opt-in: never make email verification a prerequisite for ordinary guest checkout.
  const [requestShopFirstOrderDiscount, setRequestShopFirstOrderDiscount] = useState(false);
  const [requestPrintFirstOrderDiscount, setRequestPrintFirstOrderDiscount] = useState(false);
  const [shopFirstOrderDiscountEligible, setShopFirstOrderDiscountEligible] = useState<boolean | null>(null);
  const [printFirstOrderDiscountEligible, setPrintFirstOrderDiscountEligible] = useState<boolean | null>(null);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState("0");
  const [emailCode, setEmailCode] = useState("");
  const [emailCodeSent, setEmailCodeSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const initialPrintDelivery = items.find((item) => item.printOrder?.state.zone);
  const [fulfilment, setFulfilment] = useState<Fulfilment>(() => initialPrintDelivery ? "delivery" : "pickup");
  const [deliveryStreet, setDeliveryStreet] = useState("");
  const [deliveryDirections, setDeliveryDirections] = useState("");
  const [deliveryZone, setDeliveryZone] = useState(() => initialDeliveryZone || initialPrintDelivery?.printOrder?.state.zone || "");
  useEffect(() => { setDeliveryZone(initialDeliveryZone || initialPrintDelivery?.printOrder?.state.zone || ""); }, [initialDeliveryZone, initialPrintDelivery?.printOrder?.state.zone]);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(() => initialPrintDelivery?.printOrder?.state.deliveryMethod ?? "doorstep_rider");
  const [parcelDestination, setParcelDestination] = useState(() => initialPrintDelivery?.printOrder?.state.parcelDestination ?? "");
  const [parcelService, setParcelService] = useState(() => initialPrintDelivery?.printOrder?.state.parcelService ?? "");
  const [deliveryTown, setDeliveryTown] = useState(() => initialPrintDelivery?.printOrder?.state.deliveryTown ?? "");
  const [deliveryCourier, setDeliveryCourier] = useState(() => initialPrintDelivery?.printOrder?.state.deliveryCourier ?? "");
  const [etimsRequested, setEtimsRequested] = useState(false);
  const [etimsCompanyName, setEtimsCompanyName] = useState("");
  const [etimsKraPin, setEtimsKraPin] = useState("");
  const deliveryAddress = deliveryStreet.trim()
    ? `Specific place: ${deliveryStreet.trim()}${deliveryDirections.trim() ? `; Extra directions: ${deliveryDirections.trim()}` : ""}`
    : "";
  const isUpcountryDelivery = deliveryZone === "outside-nairobi";
  const isMatatuParcel = fulfilment === "delivery" && deliveryMethod === "matatu_parcel";
  const deliveryComplete = fulfilment !== "delivery" || (!!deliveryZone && (isMatatuParcel ? parcelDestination.trim().length >= 2 && parcelService.trim().length >= 2 : isUpcountryDelivery ? deliveryTown.trim().length >= 2 && deliveryCourier.trim().length >= 2 : deliveryAddress.length >= 5));
  const deliveryMissingReason = fulfilment !== "delivery" ? "" : !deliveryZone ? "Choose your estate or destination area to see the delivery fee." : isMatatuParcel ? (!parcelDestination.trim() || !parcelService.trim() ? "Enter the destination stage and preferred SACCO or matatu service." : "") : isUpcountryDelivery ? (!deliveryTown.trim() || !deliveryCourier.trim() ? "Enter the destination town and preferred courier or parcel office." : "") : (!deliveryAddress ? "Enter the building, estate, apartment or exact street location." : "");
  const contactMissingReason = !name.trim() ? "Enter your name to continue." : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()) ? "Enter a valid email address for your invoice." : (() => { try { normalizeKenyanPhone(phone); return ""; } catch { return "Enter a valid Kenyan M-PESA number."; } })();
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [order, setOrder] = useState<CheckoutState>(null);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [message, setMessage] = useState("");
  const [customerSignedIn, setCustomerSignedIn] = useState(false);
  // State disables controls for feedback; refs close the same-tick double-click race.
  const emailRequestInFlight = useRef(false);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setCustomerSignedIn(Boolean(data.session));
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setCustomerSignedIn(Boolean(session));
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ngara_welcome_contact_v1");
      if (!saved) return;
      const contact = JSON.parse(saved) as { firstName?: string; email?: string; phone?: string };
      if (contact.firstName) setName((current) => current || contact.firstName!.slice(0, 100));
      if (contact.email) setEmail((current) => current || contact.email!.slice(0, 255));
      if (contact.phone) setPhone((current) => current || contact.phone!.slice(0, 20));
    } catch {
      // Ignore malformed or unavailable browser storage; customers can enter details manually.
    }
  }, []);

  const [checkoutDetailsReady, setCheckoutDetailsReady] = useState(false);

  // Restore non-secret checkout details for this tab only. Verification codes,
  // verification tokens, payment tokens and KRA PINs are deliberately excluded.
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("nth-checkout-details-v1");
      if (raw) {
        const saved = JSON.parse(raw) as Record<string, unknown>;
        if (typeof saved["name"] === "string") setName(saved["name"].slice(0, 100));
        if (typeof saved["email"] === "string") setEmail(saved["email"].slice(0, 255));
        if (typeof saved["phone"] === "string") setPhone(saved["phone"].slice(0, 20));
        if (saved["fulfilment"] === "pickup" || saved["fulfilment"] === "delivery") setFulfilment(saved["fulfilment"]);
        if (typeof saved["deliveryStreet"] === "string") setDeliveryStreet(saved["deliveryStreet"].slice(0, 140));
        if (typeof saved["deliveryDirections"] === "string") setDeliveryDirections(saved["deliveryDirections"].slice(0, 50));
        if (typeof saved["deliveryZone"] === "string") setDeliveryZone(saved["deliveryZone"].slice(0, 80));
        if (saved["deliveryMethod"] === "doorstep_rider" || saved["deliveryMethod"] === "matatu_parcel") setDeliveryMethod(saved["deliveryMethod"]);
        if (typeof saved["parcelDestination"] === "string") setParcelDestination(saved["parcelDestination"].slice(0, 100));
        if (typeof saved["parcelService"] === "string") setParcelService(saved["parcelService"].slice(0, 120));
        if (typeof saved["deliveryTown"] === "string") setDeliveryTown(saved["deliveryTown"].slice(0, 100));
        if (typeof saved["deliveryCourier"] === "string") setDeliveryCourier(saved["deliveryCourier"].slice(0, 120));
        // Restore customer and delivery fields, but always restart at Contact.
        // This prevents a stale tab session from bypassing required checkout steps.
        setCheckoutStep(1);
      }
    } catch {
      // Ignore malformed or unavailable tab storage.
    } finally {
      setCheckoutDetailsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!checkoutDetailsReady) return;
    try {
      window.sessionStorage.setItem("nth-checkout-details-v1", JSON.stringify({
        name, email, phone, fulfilment, deliveryStreet, deliveryDirections,
        deliveryZone, deliveryMethod, parcelDestination, parcelService,
        deliveryTown, deliveryCourier, checkoutStep,
      }));
    } catch {
      // Storage is optional; checkout remains usable without it.
    }
  }, [checkoutDetailsReady, name, email, phone, fulfilment, deliveryStreet, deliveryDirections, deliveryZone, deliveryMethod, parcelDestination, parcelService, deliveryTown, deliveryCourier, checkoutStep]);

  useEffect(() => {
    try {
      let sessionId = window.sessionStorage.getItem("nth-checkout-session");
      if (!sessionId || !/^[0-9a-f-]{36}$/i.test(sessionId)) {
        sessionId = window.crypto.randomUUID();
        window.sessionStorage.setItem("nth-checkout-session", sessionId);
      }
      setCheckoutSessionId(sessionId);
    } catch {
      setCheckoutSessionId(window.crypto.randomUUID());
    }
  }, []);

  const applyOrderStatus = useCallback((status: string, resultCode?: number | string | null, resultDescription?: string | null) => {
    if (status === "paid") {
      setPaymentState("paid");
      setMessage("Payment confirmed by Safaricom. Thank you — your order is paid.");
    } else if (status === "cancelled") {
      setPaymentState("cancelled");
      setMessage("M-PESA prompt was cancelled on your phone. No funds were deducted.");
    } else if (status === "payment_failed") {
      setPaymentState("failed");
      setMessage(Number(resultCode) === 1037 || Number(resultCode) === 2001 ? "The prompt timed out before your PIN was entered. Make sure your phone screen is unlocked, then send a fresh prompt." : resultDescription || "The payment was not completed. You can send a fresh M-PESA prompt.");
    } else {
      setMessage("We haven't received payment confirmation yet. Keep this page open while we check automatically.");
    }
  }, []);

  useEffect(() => {
    if (!order || paymentState !== "pending") return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let polls = 0;
    const poll = async () => {
      if (!active) return;
      setChecking(true);
      try {
        const result = await getMpesaOrderStatus({ data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId, retryToken: order.retryToken } });
        if (!active) return;
        if (result.status !== "pending_payment") { applyOrderStatus(result.status, result.resultCode, result.resultDescription); return; }
        polls += 1;
        if (polls >= MAX_POLLS) {
          setMessage("Safaricom has not confirmed the payment yet. Do not pay again; use Check payment status later or contact us on WhatsApp.");
          return;
        }
        timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } catch {
        if (!active) return;
        polls += 1;
        if (polls >= MAX_POLLS) setMessage("Automatic status checks have stopped. Use Check payment status or contact us on WhatsApp before trying another payment.");
        else timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
      } finally { if (active) setChecking(false); }
    };
    timer = setTimeout(() => void poll(), POLL_INTERVAL_MS);
    return () => { active = false; if (timer) clearTimeout(timer); };
  }, [applyOrderStatus, order, paymentState]);

  const merchandiseSubtotal = items.reduce((sum, item) => sum + (item.price ?? 0) * item.qty, 0);
  const hasPrinting = items.some((item) => !!item.printOrder || item.id.startsWith("svc-"));
  const hasShopItems = items.some((item) => !item.printOrder);
  const shopItemsSubtotal = items.reduce((sum, item) => sum + (!item.printOrder ? (item.price ?? 0) * item.qty : 0), 0);
  const estimatedFirstOrderDiscountKes = hasShopItems && requestShopFirstOrderDiscount && emailVerified && shopFirstOrderDiscountEligible !== false ? Math.round(Math.round(shopItemsSubtotal) * 0.05) : 0;
  const estimatedPrintingDiscountKes = hasPrinting && requestPrintFirstOrderDiscount && emailVerified && printFirstOrderDiscountEligible !== false ? onlinePrintingDiscountForCart(items) : 0;
  const hasRequestedFirstOrderOffer = requestShopFirstOrderDiscount || requestPrintFirstOrderDiscount;
  const amountNeedsServerValidation = redeemLoyalty || (hasRequestedFirstOrderOffer && !emailVerified);
  const qualifiesForFreeNairobiDeliveryForCart = deliveryMethod === "doorstep_rider" && qualifiesForFreeNairobiDelivery(deliveryZone, merchandiseSubtotal);
  const selectedDeliveryRate = calculateDeliveryFee(deliveryZone);
  const estimatedDeliveryFee = isMatatuParcel ? MATATU_PARCEL_DELIVERY_FEE_KES : qualifiesForFreeNairobiDeliveryForCart ? 0 : selectedDeliveryRate?.feeKes ?? 0;
  const selectedDeliveryArea = getDeliveryArea(deliveryZone);
  const estimatedAmountAfterFirstOrderDiscount = Math.max(
    0,
    Math.round(merchandiseSubtotal) - estimatedFirstOrderDiscountKes - estimatedPrintingDiscountKes +
      (fulfilment === "delivery" ? estimatedDeliveryFee : 0),
  );
  const eligible = items.length > 0 && items.every((item) =>
    (item.printOrder || cartProductId(item) !== null) && item.price != null && !item.pending?.length
  );
  if (!eligible) return (
    <section className="mt-4 rounded-xl border bg-card p-4" aria-label="Online checkout availability">
      <h3 className="font-semibold">Online checkout unavailable for this cart</h3>
      <p className="mt-1 text-sm text-muted-foreground">At least one item needs a price or specification confirmation before online payment. Your cart is still saved. Send the full cart to our team and we’ll confirm the details before you pay.</p>
      {items.filter((item) => item.price == null || item.pending?.length || (item.id.startsWith("svc-") && !item.printOrder)).map((item) => <p key={item.id} className="mt-2 text-xs text-muted-foreground"><strong className="text-foreground">{item.name}:</strong> {item.pending?.join(", ") || "The printing specifications or price need confirmation."}</p>)}
      <p className="mt-3 text-xs text-muted-foreground">To pay online, update the item specifications or remove items that still need a custom quote.</p>
    </section>
  );

  const requestEmailCode = async () => {
    if (!customerSignedIn) { setMessage("Sign in with a verified account email to claim first-order discounts. Guest checkout is still available without discounts."); return; }
    if (emailRequestInFlight.current) return;
    emailRequestInFlight.current = true;
    setVerifyingEmail(true); setMessage("");
    try { await sendEmailCode({ data: { email, phone, sessionId: checkoutSessionId } }); setEmailCodeSent(true); setEmailVerified(false); setVerificationToken(""); setMessage("Verification code sent. Check your inbox and spam folder."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not send verification code."); }
    finally { emailRequestInFlight.current = false; setVerifyingEmail(false); }
  };

  const confirmEmailCode = async () => {
    setVerifyingEmail(true); setMessage("");
    try { const result = await verifyEmailCode({ data: { email, phone, sessionId: checkoutSessionId, code: emailCode } }); setVerificationToken(result.verificationToken); setEmailVerified(true); setShopFirstOrderDiscountEligible(result.firstOrderDiscountEligible); setPrintFirstOrderDiscountEligible(result.firstPrintOrderDiscountEligible); setRequestShopFirstOrderDiscount((selected) => selected && result.firstOrderDiscountEligible); setRequestPrintFirstOrderDiscount((selected) => selected && result.firstPrintOrderDiscountEligible); const availableOffers = [result.firstOrderDiscountEligible ? "5% shop discount" : "", result.firstPrintOrderDiscountEligible ? "10% printing discount" : ""].filter(Boolean); setMessage(availableOffers.length ? "Email verified. Eligible offers: " + availableOffers.join(" and ") + ". Select the savings you want to claim." : "Email verified. Both first-order offers have already been used for this email or M-PESA number."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not verify email."); }
    finally { setVerifyingEmail(false); }
  };

  const startPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (contactMissingReason) {
      setCheckoutStep(1);
      setMessage(contactMissingReason);
      return;
    }
    if (!deliveryComplete) {
      setCheckoutStep(2);
      setMessage(deliveryMissingReason || "Complete your delivery details before payment.");
      return;
    }
    if (hasRequestedFirstOrderOffer && (!emailVerified || !verificationToken)) { setMessage("Verify your email to claim the selected discount."); return; }
    if (etimsRequested && (!etimsCompanyName.trim() || !/^[A-Z]\d{9}[A-Z]$/.test(etimsKraPin.trim().toUpperCase()))) {
      setMessage("Enter the company name and a valid KRA PIN to request an eTIMS invoice.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      let loyaltyAuthorizationToken: string | undefined;
      if (redeemLoyalty) {
        const { data: sessionData } = await supabase.auth.getSession();
        const accessToken = sessionData.session?.access_token;
        if (!accessToken) throw new Error("Sign in to your customer account and verify your mobile number before redeeming Ngara Rewards.");
        const authorization = await authorizeLoyaltyRedemption({
          data: { phone },
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        loyaltyAuthorizationToken = authorization.token;
      }
      const result = await initiateMpesaCheckout({
        data: {
          customerName: name,
          customerEmail: email,
          privacyTermsAccepted: true,
          ageGuardianConfirmed: true,
          etimsRequested,
          ...(etimsRequested ? { companyName: etimsCompanyName.trim(), kraPin: etimsKraPin.trim().toUpperCase() } : {}),
          requestShopFirstOrderDiscount,
          requestPrintFirstOrderDiscount,
          pointsToRedeem: redeemLoyalty ? Math.max(0, Math.floor(Number(pointsToRedeem) || 0)) : 0,
          ...(loyaltyAuthorizationToken ? { loyaltyAuthorizationToken } : {}),
          ...(hasRequestedFirstOrderOffer ? { verificationToken, sessionId: checkoutSessionId } : {}),
          phone,
          items: items.map((item) => ({ id: item.printOrder ? item.id : cartProductId(item)!, qty: item.qty, ...(item.printOrder ? { printOrder: item.printOrder, clientQuoteKes: item.price } : {}), phoneModel: item.details?.find((detail) => detail.startsWith("Phone model:"))?.slice("Phone model:".length).trim() ?? "", colour: item.details?.find((detail) => detail.startsWith("Colour:"))?.slice("Colour:".length).trim() ?? "" })),
          fulfilmentMethod: fulfilment,
          ...(fulfilment === "delivery" ? { deliveryZone, deliveryMethod, deliveryAddress: isMatatuParcel ? "" : deliveryAddress, ...(isMatatuParcel ? { parcelDestination: parcelDestination.trim(), parcelService: parcelService.trim() } : isUpcountryDelivery ? { deliveryTown: deliveryTown.trim(), deliveryCourier: deliveryCourier.trim() } : {}) } : { deliveryAddress: "" }),
        },
      });
      setOrder({ orderId: result.orderId, checkoutRequestId: result.checkoutRequestId, retryToken: result.retryToken, amountKes: result.amountKes, deliveryFeeKes: result.deliveryFeeKes, deliveryFeeWaived: result.deliveryFeeWaived === true, discountKes: result.discountKes, onlinePrintingDiscountKes: result.onlinePrintingDiscountKes ?? 0, loyaltyPointsRedeemed: result.loyaltyPointsRedeemed ?? 0, distanceKm: result.distanceKm, phone: normalizeKenyanPhone(phone) });
      setPaymentState("pending");
      setMessage("STK Push sent. Check your phone and enter your M-PESA PIN to approve the payment.");
    } catch (error) {
      setPaymentState("idle");
      setMessage(error instanceof Error ? error.message : "We couldn't start the payment. Please try again.");
    } finally { setBusy(false); }
  };

  const checkStatus = async () => {
    if (!order) return;
    setChecking(true);
    try {
      const result = await getMpesaOrderStatus({ data: { orderId: order.orderId, checkoutRequestId: order.checkoutRequestId, retryToken: order.retryToken } });
      applyOrderStatus(result.status, result.resultCode, result.resultDescription);
    } catch { setMessage("Unable to check payment status right now. Please try again shortly; do not start another payment yet."); }
    finally { setChecking(false); }
  };

  const retryPayment = async () => {
    if (!order) return;
    setBusy(true); setMessage("");
    try {
      const result = await retryMpesaOrderPayment({ data: {
        orderId: order.orderId, retryToken: order.retryToken,
      } });
      setOrder({ ...order, checkoutRequestId: result.checkoutRequestId, amountKes: result.amountKes });
      setPaymentState("pending");
      setMessage("Fresh M-PESA prompt sent. Check your phone and enter your PIN to approve.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't send a fresh M-PESA prompt. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <section className="mt-4 rounded-none border-0 bg-transparent p-0 sm:rounded-xl sm:border sm:bg-card sm:p-5" aria-label="Online checkout with M-PESA">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Order online · Pay with M-PESA</h3>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Secure checkout with an M-PESA STK Push. {hasPrinting ? "Eligible retail printing receives 10% off (up to KES 500); bulk printing keeps its volume rates. Ngara Rewards can also be used." : "You can optionally claim 5% off your first eligible shop order and use Ngara Rewards."} Payment is confirmed by Safaricom before your order is marked paid.</p>

      {order ? (
        <div className="mt-3 space-y-3">
          <div className="rounded-lg bg-secondary/50 p-3 text-sm">
            {order.onlinePrintingDiscountKes > 0 && <div className="flex justify-between text-emerald-700 dark:text-emerald-400"><span>First online print order discount (10%)</span><strong>−{formatKES(order.onlinePrintingDiscountKes)}</strong></div>}{order.discountKes > 0 && <div className="flex justify-between"><span>First-order / rewards discount</span><strong className="text-primary">−{formatKES(order.discountKes)}</strong></div>}
            {order.loyaltyPointsRedeemed > 0 && <div className="flex justify-between"><span>Ngara Rewards ({order.loyaltyPointsRedeemed} points)</span><strong className="text-primary">−{formatKES(Math.floor(order.loyaltyPointsRedeemed / 10))}</strong></div>}
            {fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery</span><strong>{order.deliveryFeeWaived ? "FREE (over KES 3,000 · within 10 km)" : formatKES(order.deliveryFeeKes)}</strong></div>}
            <div className="mt-2 flex justify-between border-t pt-2"><span className="font-semibold">Total charged</span><strong>{formatKES(order.amountKes)}</strong></div>
          </div>
          <p className="text-sm" role="status" aria-live="polite">{message}</p>
          {paymentState === "pending" && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <div className="flex items-center gap-3"><span className="mpesa-radar"><Smartphone className="relative z-10 h-8 w-8" /></span><div><p className="font-semibold">Approve the M-PESA prompt</p><p className="text-xs text-green-800 dark:text-emerald-300">Your payment status is checked automatically every 3 seconds.</p></div></div>
            <ol aria-label="M-PESA payment progress" className="mt-5 space-y-0">
  <li className="relative flex gap-3 pb-5 text-emerald-800 dark:text-emerald-200">
    <span aria-hidden="true" className="absolute left-[11px] top-6 h-[calc(100%-0.5rem)] w-px bg-emerald-300" />
    <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-600 text-white shadow-sm"><CircleCheck className="h-4 w-4" /></span>
    <span className="min-w-0 pt-0.5"><span className="block text-sm font-bold leading-5">Prompt sent</span><span className="mt-0.5 block text-xs leading-relaxed text-green-800 dark:text-emerald-300">Check your phone for the M-PESA request.</span></span>
  </li>
  <li className="relative flex gap-3 pb-5 text-green-950 dark:text-emerald-200">
    <span aria-hidden="true" className="absolute left-[11px] top-6 h-[calc(100%-0.5rem)] w-px bg-emerald-200" />
    <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-emerald-500 bg-emerald-50 text-emerald-700 shadow-[0_0_0_4px_rgba(16,185,129,0.10)]"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" /></span>
    <span className="min-w-0 pt-0.5"><span className="flex flex-wrap items-center gap-2 text-sm font-bold leading-5">Approve on phone <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800">Your action</span></span><span className="mt-0.5 block text-xs leading-relaxed text-green-800 dark:text-emerald-300">Enter your M-PESA PIN to approve the payment.</span></span>
  </li>
  <li className="relative flex gap-3 text-muted-foreground">
    <span className="relative z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-border bg-background text-xs font-semibold">3</span>
    <span className="min-w-0 pt-0.5"><span className="block text-sm font-semibold leading-5">Payment confirmed</span><span className="mt-0.5 block text-xs leading-relaxed">Safaricom verifies the transaction securely.</span></span>
  </li>
</ol>
          </div>}
          {paymentState === "pending" && <>
            <Button type="button" onClick={() => void checkStatus()} disabled={checking} className="w-full">
              {checking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CircleCheck className="mr-2 h-4 w-4" />}
              {checking ? "Checking payment…" : "Check payment status"}
            </Button>
            <p className="text-xs text-muted-foreground">Checking automatically every few seconds for up to 60 seconds. Do not pay again while this request is pending.</p>
          </>}
          {paymentState === "paid" && <>
            <div className="nth-payment-success rounded-lg border border-primary/30 bg-primary/5 p-4">
              <div className="nth-payment-confetti" aria-hidden="true">{Array.from({ length: 8 }, (_, index) => <span key={index} />)}</div>
              <div className="flex items-center gap-2 font-semibold"><CircleCheck className="nth-payment-check h-7 w-7 text-emerald-600" /> Payment confirmed</div>
              <p className="mt-2 text-sm text-muted-foreground">Your order is paid. We've sent your order confirmation and invoice to the email address you provided. Your M-PESA receipt will follow after confirmation.</p>
            </div>
            <section className="rounded-xl border border-primary/25 bg-primary/[0.045] p-4" aria-label="Track your paid order">
              <p className="font-semibold">Want to track your order?</p>
              <p className="mt-1 text-sm text-muted-foreground">{customerSignedIn
                ? "You're signed in. View live preparation and dispatch updates, print job status, and download your official receipt in your account."
                : "Sign in or create an account using the email and phone number you entered at checkout. If your order is not visible, contact us and we'll help you find it."}</p>
              <a href="/account" className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                Track Order in My Account
              </a>
            </section>
            <Button type="button" onClick={clear} className="w-full">Clear paid cart</Button>
          </>}
          {(paymentState === "failed" || paymentState === "cancelled") && <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/5 p-4">
            <p className="text-sm font-semibold">{paymentState === "cancelled" ? "No funds were deducted." : "No payment has been confirmed."}</p>
            <p className="text-xs text-muted-foreground">We'll send the new prompt only to the original checkout number: <strong>{order.phone}</strong>. If that number is incorrect, start a new checkout with the correct number.</p>
            <Button type="button" onClick={() => void retryPayment()} disabled={busy || !order.retryToken} className="w-full">
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
              {busy ? "Sending fresh prompt…" : paymentState === "cancelled" ? "Retry M-PESA prompt" : "Send fresh prompt"}
            </Button>
          </div>}
        </div>
      ) : (
        <form onSubmit={startPayment} className="mt-4 space-y-5">
          <ol className="grid grid-cols-3 gap-2" aria-label="Checkout progress">
            {([{n:1,label:"Contact"},{n:2,label:"Delivery"},{n:3,label:"Pay"}] as const).map((step) => {
              const complete = checkoutStep > step.n || paymentState === "paid";
              const active = checkoutStep === step.n;
              const canOpen = step.n === 1 || (step.n === 2 && !contactMissingReason) || (step.n === 3 && !contactMissingReason && deliveryComplete);
              return <li key={step.n} className="min-w-0">
                <button type="button" aria-label={`Step ${step.n}: ${step.label}`} aria-current={active ? "step" : undefined} aria-disabled={!canOpen} disabled={!canOpen || busy || paymentState === "paid"} onClick={() => { setCheckoutStep(step.n); setMessage(""); }} className="w-full min-w-0 text-left disabled:cursor-not-allowed">
                  <div className={`mb-2 h-[3px] rounded-full ${complete || active ? "bg-foreground" : "bg-border"}`} />
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className={`font-semibold tabular-nums ${active || complete ? "text-foreground" : "text-muted-foreground"}`}>{step.n}</span>
                    <span className={`truncate ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{step.label}</span>
                  </div>
                </button>
              </li>;
            })}
          </ol>
          {checkoutStep === 1 && <div className="space-y-4">
            <section className="rounded-xl border p-4 sm:p-5">
              <h3 className="mb-4 text-base font-semibold">Contact information</h3>
              <p className="mb-4 text-xs text-muted-foreground">Have an account? <a href="/account" className="font-semibold underline underline-offset-2">Sign in</a> to fill this in for you.</p>
              <fieldset className="space-y-3 border-0 p-0 sm:rounded-lg sm:border sm:p-3">
          <legend className="px-1 text-sm font-semibold">Contact details</legend>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-name">Your name</Label><Input id="mpesa-customer-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} required className="h-12 px-4" /></div>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-email">Email address (for your order invoice and receipt)</Label><Input id="mpesa-customer-email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); setEmailCode(""); setShopFirstOrderDiscountEligible(null); setPrintFirstOrderDiscountEligible(null); }} maxLength={255} required className="h-12 px-4" /></div>
          <div className="space-y-1.5"><Label htmlFor="mpesa-customer-phone">M-PESA phone number</Label><Input id="mpesa-customer-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="07XX XXX XXX or +254 7XX XXX XXX" value={phone} onChange={(event) => { setPhone(event.target.value); setEmailVerified(false); setVerificationToken(""); setEmailCodeSent(false); setEmailCode(""); setShopFirstOrderDiscountEligible(null); setPrintFirstOrderDiscountEligible(null); }} required className="h-12 px-4" />{(() => { try { normalizeKenyanPhone(phone); return <p className="flex items-center gap-1 text-xs font-semibold text-green-700 dark:text-emerald-400"><CircleCheck className="h-3.5 w-3.5" /> Safaricom M-PESA number ready</p>; } catch { return phone.trim().length >= 10 ? <p className="text-xs text-destructive">Enter a valid Kenyan number starting 07, 01, 254 or +254.</p> : <p className="text-xs text-muted-foreground">Accepts 07XX, 01XX, 254 or +254 formats.</p>; } })()}</div>
          </fieldset>
            </section>
            {message && <p role="alert" aria-live="assertive" className="rounded-md border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">{message}</p>}
            <Button type="button" onClick={() => setCheckoutStep(2)} disabled={!!contactMissingReason} className="h-12 w-full">Continue to delivery</Button>
            {!!contactMissingReason && <p role="status" className="text-xs text-muted-foreground">{contactMissingReason}</p>}
          </div>}
          {checkoutStep === 2 && <div className="space-y-4">
            <section className="rounded-xl border p-4 sm:p-5">
              <h3 className="mb-4 text-base font-semibold">Delivery</h3>
              <fieldset className="space-y-2 border-0 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <legend className="px-1 text-sm font-semibold">2. Fulfilment</legend>
            <p className="text-xs text-muted-foreground">{hasPrinting ? "Choose free shop pickup or rider delivery. We will confirm the delivery fee with you before dispatch; pay the rider directly on arrival." : "Choose free shop pickup or delivery. Delivery charges are confirmed separately before dispatch."}</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => { setFulfilment("pickup"); setMessage(""); }} aria-pressed={fulfilment === "pickup"} className={`rounded-lg border p-3 text-left transition-colors ${fulfilment === "pickup" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                <Store className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Shop pickup</span><span className="mt-1 block text-xs text-muted-foreground">Free</span>
              </button>
              <button type="button" onClick={() => { setFulfilment("delivery"); setMessage(""); }} aria-pressed={fulfilment === "delivery"} className={`rounded-lg border p-3 text-left transition-colors ${fulfilment === "delivery" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                <Truck className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Rider delivery</span><span className="mt-1 block text-xs text-muted-foreground">Area-based rates · calculated before payment</span>
              </button>
            </div>
          </fieldset>
          {fulfilment === "delivery" && <div className="space-y-3 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <div>
              <p className="flex items-center text-sm font-semibold"><MapPin className="mr-1 h-4 w-4" /> Delivery location</p>
              <p className="mt-1 text-xs text-muted-foreground">{isMatatuParcel ? "Your order travels by matatu parcel. Enter the destination town / stage and the SACCO or matatu service you prefer; collect at that stage." : isUpcountryDelivery ? "Upcountry courier routes keep their standard calculated fee. Provide your destination town and preferred courier / parcel office." : "Choose your area, then enter the specific building, apartment or place. Extra directions are optional."}</p>
            </div>
            {!isUpcountryDelivery && (selectedDeliveryArea?.distanceKm ?? 0) > 10 && <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Delivery option</legend>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setDeliveryMethod("doorstep_rider")} aria-pressed={deliveryMethod === "doorstep_rider"} className={`rounded-lg border p-3 text-left ${deliveryMethod === "doorstep_rider" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                  <Truck className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Direct Doorstep Rider</span><span className="mt-1 block text-xs text-muted-foreground">Road-distance rate · free within 10 km on KES 3,000+ orders</span>
                </button>
                <button type="button" onClick={() => setDeliveryMethod("matatu_parcel")} aria-pressed={deliveryMethod === "matatu_parcel"} className={`rounded-lg border p-3 text-left ${deliveryMethod === "matatu_parcel" ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-secondary/60"}`}>
                  <Store className="mb-2 h-5 w-5 text-primary" /><span className="block text-sm font-semibold">Matatu Stage Parcel</span><span className="mt-1 block text-xs text-muted-foreground">Flat KES 200 · outer Nairobi / satellite towns</span>
                </button>
              </div>
            </fieldset>}
            <div className="space-y-1.5">
              <Label htmlFor="delivery-zone">Area / zone *</Label>
              <select id="delivery-zone" value={deliveryZone} onChange={(event) => { const nextZone = event.target.value; setDeliveryZone(nextZone); if (nextZone === "outside-nairobi" || (getDeliveryArea(nextZone)?.distanceKm ?? 0) <= 10) setDeliveryMethod("doorstep_rider"); }} required className="h-12 w-full rounded-md border border-input bg-background px-4 text-sm">
                <option value="">Select your estate / area</option>
                {DELIVERY_AREAS.map((area) => { const rate = calculateDeliveryFee(area.id)!; return <option key={area.id} value={area.id}>{area.label}{rate.distanceKm !== null ? " · " + rate.distanceKm + " km" : ""} · {formatKES(rate.feeKes)}</option>; })}
              </select>
              {selectedDeliveryArea && selectedDeliveryRate && <p role="status" aria-live="polite" className="text-xs font-semibold text-primary">Estimated delivery to {selectedDeliveryArea.label}: {isMatatuParcel ? formatKES(MATATU_PARCEL_DELIVERY_FEE_KES) : qualifiesForFreeNairobiDeliveryForCart ? "FREE" : formatKES(selectedDeliveryRate.feeKes)}{selectedDeliveryRate.distanceKm !== null ? ` · ${selectedDeliveryRate.distanceKm} km from Ngara` : ""}</p>}
            </div>
            <div className="space-y-1.5">
              {isMatatuParcel ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="parcel-destination">Destination town / stage *</Label>
                    <Input id="parcel-destination" placeholder="e.g. Ruiru Town — Super Metro Stage" value={parcelDestination} onChange={(event) => setParcelDestination(event.target.value)} maxLength={100} required className="h-12 px-4" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="parcel-service">Preferred SACCO / matatu service *</Label>
                    <Input id="parcel-service" placeholder="e.g. Super Metro, Embassava, KBS" value={parcelService} onChange={(event) => setParcelService(event.target.value)} maxLength={120} required className="h-12 px-4" />
                  </div>
                </>
              ) : isUpcountryDelivery ? (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-town">Destination town / city *</Label>
                    <Input id="delivery-town" autoComplete="address-level2" placeholder="e.g. Nakuru, Eldoret, Kisumu, Nyeri, Mombasa" value={deliveryTown} onChange={(event) => setDeliveryTown(event.target.value)} maxLength={100} required className="h-12 px-4" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-courier">Preferred courier / parcel office *</Label>
                    <Input id="delivery-courier" placeholder="e.g. Eldoret Town — pickup at Fargo Courier / Easy Coach parcel office" value={deliveryCourier} onChange={(event) => setDeliveryCourier(event.target.value)} maxLength={120} required className="h-12 px-4" />
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="delivery-address">Specific place / apartment *</Label>
                  <Input id="delivery-address" autoComplete="street-address" placeholder="e.g. Diamond Plaza, Block B, Apt 12" value={deliveryStreet} onChange={(event) => { setDeliveryStreet(event.target.value); }} maxLength={140} required className="h-12 px-4" />
                  <p className="text-xs text-muted-foreground">Enter the building, estate, apartment, office or exact street location — not just the broad area.</p>
                  <div className="space-y-1.5">
                    <Label htmlFor="delivery-directions">Extra directions (optional)</Label>
                    <Input id="delivery-directions" placeholder="e.g. Opposite MP Shah Hospital, use Gate B" value={deliveryDirections} onChange={(event) => setDeliveryDirections(event.target.value)} maxLength={50} className="h-12 px-4" />
                  </div>
                </div>
              )}
            </div>
            {isMatatuParcel ? (
              <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs"><p className="font-semibold text-foreground">Matatu Stage Parcel: {formatKES(MATATU_PARCEL_DELIVERY_FEE_KES)}</p><p className="mt-1 text-muted-foreground">Flat fee. Your parcel will be sent to the stage / SACCO you specified. Free doorstep delivery does not apply to parcel service.</p></div>
            ) : qualifiesForFreeNairobiDeliveryForCart ? (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                <p className="font-semibold text-emerald-700 dark:text-emerald-400">You've unlocked free Nairobi delivery!</p>
                <p className="mt-1 text-muted-foreground">Your combined printing and shop subtotal is at least KES 3,000 and this destination is within 10 km of Highlands Plaza, Ngara. No delivery fee will be charged.</p>
              </div>
            ) : selectedDeliveryRate && selectedDeliveryArea ? (
              <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs">
                <p className="font-semibold text-foreground">Delivery to {selectedDeliveryArea.label}{selectedDeliveryRate.distanceKm !== null ? " · " + selectedDeliveryRate.distanceKm + " km" : ""}: {formatKES(selectedDeliveryRate.feeKes)}</p>
                <p className="mt-1 text-muted-foreground">The standard delivery fee applies to destinations beyond 10 km or outside Nairobi. Enter the specific building, apartment or place above. Add a short direction if it helps the rider find you.</p>
              </div>
            ) : null}
          </div>}
          
            </section>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setCheckoutStep(1)} className="h-12 flex-1">Back</Button>
              <Button type="button" onClick={() => setCheckoutStep(3)} disabled={!deliveryComplete} className="h-12 flex-1">Continue to payment</Button>
              {!!deliveryMissingReason && <p role="status" className="self-center text-xs text-muted-foreground">{deliveryMissingReason}</p>}
            </div>
          </div>}
          {checkoutStep === 3 && <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
              <span className="text-muted-foreground">Contact</span>
              <span className="min-w-0 truncate px-2 text-right text-xs font-semibold">{name} · {phone}</span>
              <button type="button" onClick={() => { setCheckoutStep(1); setMessage(""); }} aria-label="Change contact details" className="shrink-0 text-xs font-semibold text-primary">Change</button>
            </div>
            <div className="flex items-center justify-between rounded-lg border bg-card p-3 text-sm">
              <span className="text-muted-foreground">Fulfilment</span>
              <span className="font-semibold">{fulfilment === "pickup" ? "Shop pickup" : isUpcountryDelivery ? "Outside Nairobi · courier / bus parcel" : "Rider delivery"}</span>
              <button type="button" onClick={() => setCheckoutStep(2)} aria-label="Change delivery details" className="text-xs font-semibold text-primary">Change</button>
            </div>
            {fulfilment === "delivery" && <p className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">{isMatatuParcel ? `Matatu parcel: ${parcelDestination.trim()} · Preferred service: ${parcelService.trim()}` : isUpcountryDelivery ? `Destination: ${deliveryTown.trim()} · Parcel office: ${deliveryCourier.trim()}` : `Delivery location: ${deliveryAddress}`}</p>}
          <details className="rounded-lg border bg-card p-3 sm:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold [&::-webkit-details-marker]:hidden"><span>Your first-order savings &amp; rewards</span><span className="text-xs font-normal text-muted-foreground">Tap to view</span></summary>
            <div className="mt-3 space-y-3">
              <p className="text-xs text-muted-foreground">Choose your eligible savings. One email verification checks first-order discount eligibility for both offers.</p>
              {(hasShopItems || hasPrinting) && <div className="space-y-3">
              <div><p className="text-sm font-semibold">Your first-order savings</p><p className="mt-1 text-xs text-muted-foreground">Choose either offer or claim both. One email verification checks your eligibility for both offers.</p></div>
              {hasShopItems && <div className="space-y-1"><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={requestShopFirstOrderDiscount} disabled={shopFirstOrderDiscountEligible === false} onChange={(event) => setRequestShopFirstOrderDiscount(event.target.checked)} className="mt-1 h-4 w-4 accent-primary" /><span><span className="block text-sm font-semibold">Claim 5% off phone accessories</span><span className="mt-0.5 block text-xs text-muted-foreground">First eligible online shop order. Applies only to phone accessories.</span></span></label>{shopFirstOrderDiscountEligible === false && <p role="status" className="pl-7 text-xs text-muted-foreground">This email or M-PESA number has already used the first-order shop offer.</p>}</div>}
              {hasPrinting && <div className="space-y-1"><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={requestPrintFirstOrderDiscount} disabled={printFirstOrderDiscountEligible === false} onChange={(event) => setRequestPrintFirstOrderDiscount(event.target.checked)} className="mt-1 h-4 w-4 accent-primary" /><span><span className="block text-sm font-semibold">Claim 10% off printing (up to KES 500)</span><span className="mt-0.5 block text-xs text-muted-foreground">First eligible online print order. Bulk printing and photocopying retain their volume rates.</span></span></label>{printFirstOrderDiscountEligible === false && <p role="status" className="pl-7 text-xs text-muted-foreground">This email or M-PESA number has already used the first online print order offer.</p>}</div>}
              <p className="text-xs text-muted-foreground">We match your verified email and M-PESA number against previous paid orders. You can continue at the regular price if you skip both offers.</p>
            </div>}
              <div className="space-y-3 border-t border-primary/20 bg-primary/[0.035] py-3 sm:rounded-lg sm:border sm:p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={redeemLoyalty} onChange={(event) => { setRedeemLoyalty(event.target.checked); setMessage(""); }} className="mt-1 h-4 w-4 accent-primary" />
              <span><span className="block text-sm font-semibold">Use my Ngara Rewards points</span><span className="mt-1 block text-xs text-muted-foreground">Earn 1 point per KES 100 spent on paid orders. Redeem 10 points for KES 1 off, including printing orders. Rewards redemption requires a signed-in account with verified mobile ownership. Email verification is only for discounts.</span></span>
            </label>
            {redeemLoyalty && <div className="space-y-1.5"><Label htmlFor="mobile-loyalty-points">Points to redeem</Label><Input id="mobile-loyalty-points" type="number" min="10" max="250000" step="10" inputMode="numeric" value={pointsToRedeem} onChange={(event) => setPointsToRedeem(event.target.value.replace(/\\D/g, "").slice(0, 6))} /><p className="text-xs text-muted-foreground">Enter points in multiples of 10. Your selected points are worth <strong className="text-foreground">{formatKES(Math.floor((Number(pointsToRedeem) || 0) / 10))}</strong> off. Your balance, mobile ownership and eligible order total are checked securely.</p></div>}
          </div>
            </div>
          </details>
            {(hasShopItems || hasPrinting) && <div className="hidden space-y-3 rounded-lg border bg-card p-3 sm:block sm:p-4">
              <div><p className="text-sm font-semibold">Your first-order savings</p><p className="mt-1 text-xs text-muted-foreground">Choose either offer or claim both. One email verification checks your eligibility for both offers.</p></div>
              {hasShopItems && <div className="space-y-1"><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={requestShopFirstOrderDiscount} disabled={shopFirstOrderDiscountEligible === false} onChange={(event) => setRequestShopFirstOrderDiscount(event.target.checked)} className="mt-1 h-4 w-4 accent-primary" /><span><span className="block text-sm font-semibold">Claim 5% off phone accessories</span><span className="mt-0.5 block text-xs text-muted-foreground">First eligible online shop order. Applies only to phone accessories.</span></span></label>{shopFirstOrderDiscountEligible === false && <p role="status" className="pl-7 text-xs text-muted-foreground">This email or M-PESA number has already used the first-order shop offer.</p>}</div>}
              {hasPrinting && <div className="space-y-1"><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={requestPrintFirstOrderDiscount} disabled={printFirstOrderDiscountEligible === false} onChange={(event) => setRequestPrintFirstOrderDiscount(event.target.checked)} className="mt-1 h-4 w-4 accent-primary" /><span><span className="block text-sm font-semibold">Claim 10% off printing (up to KES 500)</span><span className="mt-0.5 block text-xs text-muted-foreground">First eligible online print order. Bulk printing and photocopying retain their volume rates.</span></span></label>{printFirstOrderDiscountEligible === false && <p role="status" className="pl-7 text-xs text-muted-foreground">This email or M-PESA number has already used the first online print order offer.</p>}</div>}
              <p className="text-xs text-muted-foreground">We match your verified email and M-PESA number against previous paid orders. You can continue at the regular price if you skip both offers.</p>
            </div>}
          {hasRequestedFirstOrderOffer && <div className="space-y-2 border-t pt-3">
            <div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold">Verify your email to claim your discounts</p>{emailVerified && <span className="text-xs font-semibold text-green-700 dark:text-emerald-400">Verified</span>}</div>
            {!emailVerified && <>
              <Button type="button" variant="outline" onClick={() => void requestEmailCode()} disabled={!customerSignedIn || verifyingEmail || !checkoutSessionId || !email.includes("@") || phone.trim().length < 10} className="w-full">
                {verifyingEmail ? "Please wait…" : emailCodeSent ? "Resend verification code" : "Email me a verification code"}
              </Button>
              {emailCodeSent && <div className="flex gap-2"><Input aria-label="Email verification code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" maxLength={6} value={emailCode} onChange={(event) => setEmailCode(event.target.value.replace(/\\D/g, "").slice(0, 6))} /><Button type="button" onClick={() => void confirmEmailCode()} disabled={verifyingEmail || emailCode.length !== 6}>Verify</Button></div>}
            </>}
            <p className="text-xs text-muted-foreground">Sign in and enter your verified account email to receive a code. Codes expire after 10 minutes. Guest checkout remains available without first-order discounts.</p>
          </div>}
          <div className="hidden space-y-3 border-t border-primary/20 bg-primary/[0.035] py-3 sm:block sm:rounded-lg sm:border sm:p-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={redeemLoyalty} onChange={(event) => { setRedeemLoyalty(event.target.checked); setMessage(""); }} className="mt-1 h-4 w-4 accent-primary" />
              <span><span className="block text-sm font-semibold">Use my Ngara Rewards points</span><span className="mt-1 block text-xs text-muted-foreground">Earn 1 point per KES 100 spent on paid orders. Redeem 10 points for KES 1 off, including printing orders. Rewards redemption requires a signed-in account with verified mobile ownership. Email verification is only for discounts.</span></span>
            </label>
            {redeemLoyalty && <div className="space-y-1.5"><Label htmlFor="loyalty-points">Points to redeem</Label><Input id="loyalty-points" type="number" min="10" max="250000" step="10" inputMode="numeric" value={pointsToRedeem} onChange={(event) => setPointsToRedeem(event.target.value.replace(/\\D/g, "").slice(0, 6))} /><p className="text-xs text-muted-foreground">Enter points in multiples of 10. Your selected points are worth <strong className="text-foreground">{formatKES(Math.floor((Number(pointsToRedeem) || 0) / 10))}</strong> off. Your balance, mobile ownership and eligible order total are checked securely.</p></div>}
          </div>
          <section className="space-y-2 border-t py-3 sm:rounded-lg sm:border sm:p-3">
            <h4 className="text-sm font-semibold">3. Pay with M-PESA</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span>Items subtotal</span><strong>{formatKES(merchandiseSubtotal)}</strong></div>
              {estimatedPrintingDiscountKes > 0 && <div className="flex justify-between font-semibold text-emerald-700 dark:text-emerald-400"><span>First online print order discount (10%)</span><strong>−{formatKES(estimatedPrintingDiscountKes)}</strong></div>}{estimatedFirstOrderDiscountKes > 0 && <div className="flex justify-between text-primary"><span>Estimated first-order shop discount (5%)</span><strong>−{formatKES(estimatedFirstOrderDiscountKes)}</strong></div>}
              {hasRequestedFirstOrderOffer && !emailVerified && <p className="text-xs text-muted-foreground">Your selected first-order savings will be calculated after one email verification.</p>}{hasPrinting && <p className="text-xs text-muted-foreground">First-time online print customers save 10% on eligible retail marketing prints, up to KES 500. Bulk printing and photocopying keep their existing volume rates.</p>}
              {redeemLoyalty && <p className="text-xs text-muted-foreground">Your rewards balance and final redemption will be checked securely before the M-PESA prompt.</p>}
              {fulfilment === "delivery" && <div className="flex justify-between"><span>Delivery · {isMatatuParcel ? "Matatu Stage Parcel" : selectedDeliveryArea?.label ?? "Select an area"}</span><strong>{isMatatuParcel ? formatKES(MATATU_PARCEL_DELIVERY_FEE_KES) : qualifiesForFreeNairobiDeliveryForCart ? "FREE (over KES 3,000 · within 10 km)" : selectedDeliveryRate ? formatKES(selectedDeliveryRate.feeKes) : "Select an area"}</strong></div>}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>{amountNeedsServerValidation ? "Amount to pay" : estimatedFirstOrderDiscountKes > 0 || estimatedPrintingDiscountKes > 0 ? "Estimated amount to pay" : "Amount to pay now"}</span>
                <strong>{amountNeedsServerValidation ? "Confirmed before M-PESA prompt" : formatKES(estimatedAmountAfterFirstOrderDiscount)}</strong>
              </div>
            </div>
            <details className="rounded-md border p-3" onToggle={(event) => setEtimsRequested(event.currentTarget.open)}>
              <summary className="cursor-pointer list-none text-sm font-semibold [&::-webkit-details-marker]:hidden">Need a corporate eTIMS invoice? <span className="font-normal text-muted-foreground">+</span></summary>
              <div className="mt-3 space-y-3">
                <p className="text-xs text-muted-foreground">Optional. Add your business details to request an eTIMS invoice. We’ll confirm availability before processing; this website does not automatically fiscalise invoices.</p>
                {etimsRequested && <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="checkout-etims-company">Company name</Label>
                  <Input id="checkout-etims-company" value={etimsCompanyName} onChange={(event) => setEtimsCompanyName(event.target.value)} maxLength={160} required placeholder="Enter the company name for the eTIMS invoice" />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="checkout-etims-pin">KRA PIN</Label>
                  <Input id="checkout-etims-pin" value={etimsKraPin} onChange={(event) => setEtimsKraPin(event.target.value.toUpperCase().replace(/\s/g, ""))} maxLength={11} required placeholder="Enter the KRA PIN for the eTIMS invoice" />
                  <p className="text-xs text-muted-foreground">Format: A123456789Z</p>
                </div>
                </div>}
              </div>
            </details>
          </section>
          {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
          <Button type="submit" disabled={busy || (etimsRequested && (!etimsCompanyName.trim() || !/^[A-Z]\d{9}[A-Z]$/.test(etimsKraPin.trim().toUpperCase()))) || (hasRequestedFirstOrderOffer && (!emailVerified || !verificationToken)) || (redeemLoyalty && (!Number.isSafeInteger(Number(pointsToRedeem)) || Number(pointsToRedeem) < 1)) || !deliveryComplete} className="h-12 w-full bg-green-600 text-white hover:bg-green-700">
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Smartphone className="mr-2 h-4 w-4" />}
            {busy ? "Sending STK Push…" : hasRequestedFirstOrderOffer && !emailVerified ? "Continue to M-PESA payment" : "Pay " + formatKES(estimatedAmountAfterFirstOrderDiscount) + " via M-PESA STK"}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-muted-foreground"><span aria-hidden="true">🔒</span> Secure Safaricom M-PESA STK Push · Free pickup at Highlands Plaza, Ngara · Nairobi delivery options and fees shown before payment.</p>
          {((hasRequestedFirstOrderOffer || redeemLoyalty) && (!emailVerified || !verificationToken)) && <p role="status" className="text-xs text-muted-foreground">Email verification is only required for the selected discounts. Guest checkout remains available without discounts or rewards.</p>}
          {redeemLoyalty && (!Number.isSafeInteger(Number(pointsToRedeem)) || Number(pointsToRedeem) < 1) && <p role="status" className="text-xs text-muted-foreground">Enter a valid number of Ngara Rewards points to redeem, or switch rewards redemption off.</p>}
          {!deliveryComplete && <p role="status" className="text-xs text-muted-foreground">{deliveryMissingReason}</p>}
          {etimsRequested && (!etimsCompanyName.trim() || !/^[A-Z]\d{9}[A-Z]$/.test(etimsKraPin.trim().toUpperCase())) && <p role="status" className="text-xs text-muted-foreground">Enter the company name and a valid KRA PIN, or close the eTIMS invoice section.</p>}
          <p className="text-center text-xs leading-relaxed text-muted-foreground">By completing your payment, you agree to our <a href="/terms" className="font-semibold underline underline-offset-2">Terms of Service</a> and <a href="/privacy" className="font-semibold underline underline-offset-2">Privacy Policy</a>, and confirm you are 18 or older.</p>
          <p className="text-xs text-muted-foreground">The server independently rechecks product prices, stock and delivery fees before requesting payment. Doorstep rider delivery is KES 150 for the first 3 km, then KES 35 per additional kilometre; Matatu Stage Parcel is KES 200 flat; upcountry courier delivery remains KES 400 flat. Your order is marked paid only after Safaricom verifies the transaction.</p>
          
            </div>}
        </form>
      )}
    </section>
  );
}
