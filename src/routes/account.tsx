import { privatePageHead } from "@/lib/seo";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowDownToLine, FileText, LogOut, Mail, Package, Printer, RefreshCw, ShieldCheck, Eye, EyeOff, ShoppingBag, Gift, Settings, Headset } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { getCustomerPortalData } from "@/lib/customer-portal.functions";
import { useCart } from "@/lib/cart";
import { BUSINESS, waLink } from "@/lib/business";
import { applyReferralCode, getMyReferralCode } from "@/lib/customer-referrals.functions";
import { getMyWhatsAppConsent, saveMyWhatsAppConsent } from "@/lib/customer-whatsapp-consent.functions";
import { getMyPrivacyRequests, submitPrivacyRequest } from "@/lib/privacy-requests.functions";
import { normalizeKenyanPhone } from "@/lib/mpesa";

type PortalData = Awaited<ReturnType<typeof getCustomerPortalData>>;
type PortalOrder = PortalData["orders"][number];
type PrintJob = PortalData["printJobs"][number];
type LoyaltyEntry = PortalData["loyalty"]["history"][number];

export const Route = createFileRoute("/account")({
  head: () => privatePageHead("/account", "My Orders & Files | Ngara Tech Hub", "Sign in to track your Ngara Tech Hub shop orders, print jobs and receipts."),
  component: CustomerAccountPage,
});

const statusLabel: Record<string, string> = {
  paid: "Payment confirmed", processing: "Being prepared", ready_for_collection: "Ready for collection",
  ready_for_dispatch: "Ready for dispatch", shipped: "Shipped", delivered: "Delivered",
  completed: "Completed", cancelled: "Cancelled",
};
const printStatusLabel: Record<string, string> = {
  received: "Order received", reviewing: "Reviewing", quoted: "Quote ready",
  awaiting_deposit: "Awaiting deposit", approved: "Approved", in_production: "In print", tape_binding: "Tape binding",
  ready_for_collection: "Ready for collection", completed: "Completed", cancelled: "Cancelled",
};
const money = (value: number | null | undefined) => `KSh ${Number(value || 0).toLocaleString("en-KE")}`;
const date = (value: string | null | undefined) => value ? new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" }) : "—";

type Milestone = { key: string; label: string; detail: string };

function MilestoneStepper({ steps, currentIndex, selectedStep, onSelect, label }: {
  steps: Milestone[];
  currentIndex: number;
  selectedStep: number | null;
  onSelect: (index: number) => void;
  label: string;
}) {
  const detailIndex = selectedStep ?? Math.max(0, currentIndex);
  const progress = steps.length > 1 ? Math.max(0, currentIndex) / (steps.length - 1) * 100 : 0;
  return <div className="mt-5">
    <div className="account-milestone-scroll -mx-1 overflow-x-auto px-1 pb-2" role="region" aria-label="Order progress milestones" tabIndex={0}>
      <div className="relative min-w-[34rem] px-1 md:min-w-0 md:px-2 account-milestone-track">
      <div className="absolute left-5 right-5 top-4 h-1 rounded-full bg-muted" />
      <div className="absolute left-5 right-5 top-4 h-1 rounded-full bg-emerald-500 transition-all duration-500" style={{ transform: `scaleX(${progress / 100})`, transformOrigin: "left center" }} />
      <ol aria-label={label} className="account-milestone-list relative grid gap-2 sm:gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step, index) => {
          const complete = index <= currentIndex;
          const current = index === currentIndex;
          return <li key={step.key} className="min-w-0">
            <button type="button" onClick={() => onSelect(index)} aria-pressed={detailIndex === index} className="group flex w-full flex-col items-center text-center">
              <span className={`grid h-8 w-8 place-items-center rounded-full border-2 text-xs font-extrabold transition-all duration-300 ${complete ? "border-emerald-500 bg-emerald-500 text-white shadow-sm shadow-emerald-500/25" : "border-muted-foreground/30 bg-card text-muted-foreground"} ${current ? "milestone-current ring-4 ring-emerald-500/20" : ""}`}>
                {complete ? <span aria-hidden="true">✓</span> : index + 1}
              </span>
              <span className={`mt-2 block text-[10px] leading-tight sm:text-xs ${current ? "font-extrabold text-emerald-700 dark:text-emerald-400" : complete ? "font-bold text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"} group-hover:text-foreground`}>{step.label}</span>
            </button>
          </li>;
        })}
      </ol>
      </div>
    </div>
    <div className="mt-3 rounded-xl border border-emerald-500/15 bg-emerald-500/5 px-3.5 py-3" aria-live="polite">
      <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">{steps[detailIndex]?.label}{detailIndex === currentIndex ? " · Current milestone" : detailIndex < currentIndex ? " · Completed" : " · Next step"}</p>
      <p className="mt-1 text-xs leading-5 text-muted-foreground">{steps[detailIndex]?.detail}</p>
    </div>
  </div>;
}

function OrderProgress({ status, delivery }: { status: string; delivery: boolean }) {
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const steps: Milestone[] = delivery
    ? [
        { key: "paid", label: "Paid", detail: "Your payment has been confirmed. Your order is now in our fulfilment queue." },
        { key: "processing", label: "Preparing", detail: "Our team is checking and preparing your items before dispatch." },
        { key: "ready_for_dispatch", label: "Packed", detail: "Your order is packed and ready to be handed to the delivery rider." },
        { key: "shipped", label: "Shipped", detail: "Your order has left the shop and is on its way to your delivery address." },
        { key: "delivered", label: "Delivered", detail: "Your order has been marked as delivered." },
      ]
    : [
        { key: "paid", label: "Paid", detail: "Your payment has been confirmed and your order is in our fulfilment queue." },
        { key: "processing", label: "Preparing", detail: "Our team is picking and preparing your items for collection." },
        { key: "ready_for_collection", label: "Ready", detail: "Your order is ready. Visit Ngara Tech Hub at Highlands Plaza, Ngara, opposite Qwetu Parklands." },
        { key: "completed", label: "Collected", detail: "Your order has been collected. Thank you for shopping with Ngara Tech Hub." },
      ];
  if (status === "cancelled") return <p className="mt-3 text-xs font-semibold text-destructive">This order was cancelled.</p>;
  const activeIndex = steps.findIndex((step) => step.key === status);
  const currentIndex = activeIndex >= 0 ? activeIndex : status === "delivered" ? steps.length - 1 : -1;
  return <MilestoneStepper steps={steps} currentIndex={currentIndex} selectedStep={selectedStep} onSelect={(index) => setSelectedStep(selectedStep === index ? null : index)} label="Shop order progress. Select a milestone for details." />;
}

function PrintJobProgress({ status }: { status: string }) {
  const [selectedStep, setSelectedStep] = useState<number | null>(null);
  const steps: Milestone[] = [
    { key: "received", label: "Received", detail: "Your print request has been received by our team." },
    { key: "reviewing", label: "Review", detail: "We are checking your files, specifications and print requirements." },
    { key: "quoted", label: "Quote", detail: status === "awaiting_deposit" ? "Your quote is ready. The job is waiting for the required deposit." : "Your print quote is ready for review." },
    { key: "approved", label: "Approved", detail: "Your specifications and quote have been approved. Production can proceed." },
    { key: "in_production", label: "Production", detail: status === "tape_binding" ? "Your documents are being tape bound." : "Your documents are currently being printed and finished." },
    { key: "ready_for_collection", label: "Ready", detail: "Your print job is ready for collection at Ngara Tech Hub, Highlands Plaza, Ngara." },
    { key: "completed", label: "Collected", detail: "Your print job has been completed. Thank you for choosing Ngara Tech Hub." },
  ];
  if (status === "cancelled") return <p className="mt-3 text-xs font-semibold text-destructive">This print job was cancelled.</p>;
  const currentIndex = steps.findIndex((step) => step.key === status || (step.key === "quoted" && status === "awaiting_deposit") || (step.key === "in_production" && status === "tape_binding"));
  return <MilestoneStepper steps={steps} currentIndex={currentIndex} selectedStep={selectedStep} onSelect={(index) => setSelectedStep(selectedStep === index ? null : index)} label="Print job progress. Select a milestone for details." />;
}

function CustomerAccountPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const [sessionPhone, setSessionPhone] = useState<string | null>(null);
  const [rewardsPhone, setRewardsPhone] = useState("");
  const [rewardsOtp, setRewardsOtp] = useState("");
  const [rewardsOtpSent, setRewardsOtpSent] = useState(false);
  const [rewardsOtpBusy, setRewardsOtpBusy] = useState(false);
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [authMode, setAuthMode] = useState<"password" | "signup" | "otp" | "magic" | "forgot">("password");
  const [fullName, setFullName] = useState("");
  const [ageGuardianConfirmed, setAgeGuardianConfirmed] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [error, setError] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [referralNotice, setReferralNotice] = useState("");
  const [referralLoading, setReferralLoading] = useState(false);
  const [referralError, setReferralError] = useState("");
  const [referralNeedsVerification, setReferralNeedsVerification] = useState(false);
  const [accountPhone, setAccountPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneVerificationSent, setPhoneVerificationSent] = useState(false);
  const [phoneVerificationBusy, setPhoneVerificationBusy] = useState(false);
  const [whatsAppPhone, setWhatsAppPhone] = useState("");
  const [whatsAppOptIn, setWhatsAppOptIn] = useState(false);
  const [whatsAppSaving, setWhatsAppSaving] = useState(false);
  const [privacyRequestType, setPrivacyRequestType] = useState<"access" | "correction" | "deletion" | "restriction" | "objection" | "portability" | "consent_withdrawal" | "other">("access");
  const [privacyRequestDetails, setPrivacyRequestDetails] = useState("");
  const [privacyRequestSaving, setPrivacyRequestSaving] = useState(false);
  const [privacyRequests, setPrivacyRequests] = useState<Awaited<ReturnType<typeof getMyPrivacyRequests>>>([]);
  const [accountTab, setAccountTab] = useState<"orders" | "prints" | "invoices" | "rewards" | "settings">("orders");
  const accountTabHash = { orders: "shop-orders", prints: "print-jobs", invoices: "invoices", rewards: "rewards", settings: "account-preferences" } as const;

  const initialDeepLink = useRef<keyof typeof accountTabHash | null>(null);
  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const initialTab = Object.entries(accountTabHash).find(([, value]) => value === hash)?.[0] as keyof typeof accountTabHash | undefined;
    if (initialTab) {
      initialDeepLink.current = initialTab;
      setAccountTab(initialTab);
    }
  }, []);

  useEffect(() => {
    const deepLinkTab = initialDeepLink.current;
    if (!deepLinkTab) return;
    initialDeepLink.current = null;
    const target = document.getElementById(accountTabHash[deepLinkTab]);
    if (target) target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }, [accountTab]);

  const selectAccountTab = (tab: keyof typeof accountTabHash) => {
    setAccountTab(tab);
  };

  const sendAccountPhoneVerification = async () => {
    setPhoneVerificationBusy(true);
    try {
      const phone = "+" + normalizeKenyanPhone(accountPhone);
      const { error: updateError } = await supabase.auth.updateUser({ phone });
      if (updateError) throw updateError;
      setAccountPhone(phone);
      setPhoneVerificationSent(true);
      setPhoneOtp("");
      toast.success("Verification code sent by SMS. Enter it below to verify your mobile number.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "We couldn't send a phone verification code.");
    } finally {
      setPhoneVerificationBusy(false);
    }
  };

  const confirmAccountPhoneVerification = async () => {
    setPhoneVerificationBusy(true);
    try {
      const phone = "+" + normalizeKenyanPhone(accountPhone);
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone,
        token: phoneOtp,
        type: "phone_change",
      });
      if (verifyError) throw verifyError;
      setPhoneVerificationSent(false);
      setPhoneOtp("");
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.access_token) await loadPortal(sessionData.session.access_token, true);
      toast.success("Your mobile number is verified. Ngara Rewards referrals and redemption are now available.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "That phone verification code could not be confirmed.");
    } finally {
      setPhoneVerificationBusy(false);
    }
  };
  const [shopFilter, setShopFilter] = useState<"all" | "active" | "ready" | "completed">("all");

  const loadPortal = async (accessToken: string, quiet = false) => {
    if (!quiet) setLoading(true);
    setError("");
    try {
      // The shared login portal serves customers and staff. Route admins to their dashboard
      // using the database role, never a user-selected role or email-address check.
      const { data: authData } = await supabase.auth.getUser();
      if (authData.user) {
        setSessionEmail(authData.user.email ?? null);
        setSessionPhone(authData.user.phone ?? null);
        const { data: isAdmin, error: roleError } = await supabase.rpc("has_role", {
          _user_id: authData.user.id,
          _role: "admin",
        });
        if (!roleError && isAdmin) {
          setPortal(null);
          await navigate({ to: "/admin" });
          return;
        }
      }
      const referralHeaders = { Authorization: "Bearer " + accessToken };
      // Load privacy requests with the rest of the customer workspace. Keep this
      // request isolated so a privacy-request API issue cannot hide orders/rewards.
      const privacyRequestsPromise = getMyPrivacyRequests({ headers: referralHeaders })
        .then((requests) => ({ requests }))
        .catch((privacyError: unknown) => ({ privacyError }));
      const result = await getCustomerPortalData({
        data: {},
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setPortal(result);
      setSessionEmail(result.email);
      setSessionPhone(result.phone ? `+${result.phone}` : null);
      const privacyResult = await privacyRequestsPromise;
      if ("requests" in privacyResult) {
        setPrivacyRequests(privacyResult.requests);
      } else {
        console.warn("[CUSTOMER PORTAL] Privacy requests unavailable", privacyResult.privacyError);
        setPrivacyRequests([]);
      }
      const authUser = authData.user;
      setAccountPhone(authUser?.phone ?? "");
      const hasVerifiedReferralPhone = Boolean(authUser?.phone && authUser?.phone_confirmed_at);
      setReferralNeedsVerification(!hasVerifiedReferralPhone);
      setReferralError("");
      setReferralLoading(hasVerifiedReferralPhone);
      try {
        const incomingUrl = new URL(window.location.href);
        const incomingCode = incomingUrl.searchParams.get("ref") || window.localStorage.getItem("nth_referral_code");
        if (incomingCode && /^[A-Za-z0-9]{8}$/.test(incomingCode)) {
          if (hasVerifiedReferralPhone) {
            try {
              const applied = await applyReferralCode({ data: { code: incomingCode }, headers: referralHeaders });
              setReferralNotice(applied.message);
            } catch (applyError) {
              setReferralNotice(applyError instanceof Error ? applyError.message : "Referral could not be applied.");
            }
            window.localStorage.removeItem("nth_referral_code");
          } else {
            setReferralNotice("Verify the mobile number on your account before applying a referral code.");
            window.localStorage.setItem("nth_referral_code", incomingCode);
          }
          incomingUrl.searchParams.delete("ref");
          window.history.replaceState({}, "", incomingUrl.toString());
        }
        if (hasVerifiedReferralPhone) {
          const referral = await getMyReferralCode({ data: {}, headers: referralHeaders });
          setReferralCode(referral.code);
        } else {
          setReferralCode("");
        }
      } catch (cause) {
        console.error("[CUSTOMER PORTAL] Referral setup unavailable", cause);
        setReferralError(cause instanceof Error ? cause.message : "We couldn't prepare your referral link. Please try again.");
      } finally {
        setReferralLoading(false);
      }
      try {
        const consent = await getMyWhatsAppConsent({ data: {}, headers: referralHeaders });
        setWhatsAppPhone(consent.phone);
        setWhatsAppOptIn(consent.optedIn);
      } catch (consentError) {
        console.warn("[CUSTOMER PORTAL] WhatsApp preferences unavailable", consentError);
      }
    } catch (err) {
      setPortal(null);
      setError(err instanceof Error ? err.message : "We couldn't load your account.");
    } finally {
      if (!quiet) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) void loadPortal(data.session.access_token);
      else setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
      if (!active) return;
      if (session) {
        void loadPortal(session.access_token);
      } else {
        setPortal(null);
        setSessionEmail(null);
        setSessionPhone(null);
        setPrivacyRequests([]);
        setLoading(false);
      }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  // Keep customer tracking current when staff updates a shop order or print job.
  // Realtime is the fast path; periodic refresh is the fallback if the browser
  // connection or database realtime publication is unavailable.
  useEffect(() => {
    if (!sessionEmail) return;
    let active = true;
    let refreshInProgress = false;
    const refresh = async () => {
      if (refreshInProgress) return;
      refreshInProgress = true;
      try {
        const { data } = await supabase.auth.getSession();
        if (active && data.session) await loadPortal(data.session.access_token, true);
      } catch (refreshError) {
        console.warn("[CUSTOMER PORTAL] Background order refresh failed", refreshError);
      } finally {
        refreshInProgress = false;
      }
    };
    const channel = supabase.channel(`customer-order-tracking-${sessionEmail}`)
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "orders",
        filter: `customer_email=eq.${sessionEmail}`,
      }, () => { void refresh(); })
      .on("postgres_changes", {
        event: "UPDATE", schema: "public", table: "enquiries",
        filter: `email=eq.${sessionEmail}`,
      }, () => { void refresh(); })
      .subscribe();
    const fallback = window.setInterval(() => { void refresh(); }, 30_000);
    return () => {
      active = false;
      window.clearInterval(fallback);
      void supabase.removeChannel(channel);
    };
  }, [sessionEmail]);

  const sendRewardsOtp = async () => {
    setRewardsOtpBusy(true);
    try {
      const phone = `+${normalizeKenyanPhone(rewardsPhone)}`;
      const { error: otpError } = await supabase.auth.signInWithOtp({
        phone,
        options: {
          shouldCreateUser: true,
          data: {
            age_guardian_confirmation: true,
            age_guardian_confirmation_version: "2026-12-14",
            age_guardian_confirmed_at: new Date().toISOString(),
          },
        },
      });
      if (otpError) throw otpError;
      setRewardsPhone(phone);
      setRewardsOtp("");
      setRewardsOtpSent(true);
      toast.success("SMS code sent. Enter it to securely view the rewards linked to this number.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "We couldn't send your rewards verification code.");
    } finally {
      setRewardsOtpBusy(false);
    }
  };

  const verifyRewardsOtp = async () => {
    setRewardsOtpBusy(true);
    try {
      const phone = `+${normalizeKenyanPhone(rewardsPhone)}`;
      const { error: verifyError } = await supabase.auth.verifyOtp({
        phone,
        token: rewardsOtp.trim(),
        type: "sms",
      });
      if (verifyError) throw verifyError;
      setRewardsOtpSent(false);
      setRewardsOtp("");
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) throw new Error("Your number was verified, but we couldn't open your rewards. Please try signing in again.");
      await loadPortal(sessionData.session.access_token);
      setAccountTab("rewards");
      toast.success("Your mobile number is verified. Your Ngara Rewards balance is ready.");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "That verification code could not be confirmed.");
    } finally {
      setRewardsOtpBusy(false);
    }
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!normalized) return;
    setSending(true);
    try {
      if (authMode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(normalized, {
          redirectTo: `${window.location.origin}/account`,
        });
        if (authError) throw authError;
        toast.success("Password reset instructions sent. Check your email.");
        setAuthMode("password");
        return;
      } else if (authMode === "signup") {
        if (!ageGuardianConfirmed) { toast.error("Confirm the adult or parent/guardian declaration to continue."); return; }
        const referralFromUrl = new URL(window.location.href).searchParams.get("ref");
        if (referralFromUrl && /^[A-Za-z0-9]{8}$/.test(referralFromUrl)) {
          window.localStorage.setItem("nth_referral_code", referralFromUrl);
        }
        if (password !== confirmPassword) {
          toast.error("Your passwords do not match.");
          return;
        }
        const emailRedirect = new URL("/account", window.location.origin);
        if (referralFromUrl && /^[A-Za-z0-9]{8}$/.test(referralFromUrl)) emailRedirect.searchParams.set("ref", referralFromUrl);
        const { error: authError } = await supabase.auth.signUp({
          email: normalized,
          password,
          options: {
            emailRedirectTo: emailRedirect.toString(),
            data: { full_name: fullName.trim(), age_guardian_confirmation: true, age_guardian_confirmation_version: "2026-12-14", age_guardian_confirmed_at: new Date().toISOString() },
          },
        });
        if (authError) throw authError;
        setVerificationPending(true);
        setAuthMode("password");
        setPassword("");
        setConfirmPassword("");
        toast.success("Account created. Check your inbox for the verification link.");
      } else if (authMode === "password") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: normalized, password });
        if (authError) throw authError;
      } else if (authMode === "magic") {
        const { error: authError } = await supabase.auth.signInWithOtp({ email: normalized, options: { emailRedirectTo: `${window.location.origin}/account` } });
        if (authError) throw authError;
        toast.success("Secure sign-in link sent. Check your email.");
      } else if (!otpSent) {
        const { error: authError } = await supabase.auth.signInWithOtp({
          email: normalized,
          options: { shouldCreateUser: true },
        });
        if (authError) throw authError;
        setOtpSent(true);
        toast.success("A one-time code has been requested. Check your email.");
      } else {
        const { error: authError } = await supabase.auth.verifyOtp({
          email: normalized,
          token: otp.trim(),
          type: "email",
        });
        if (authError) throw authError;
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't complete sign-in. Please try again.");
    } finally {
      setSending(false);
    }
  };


  const handleGoogleSignIn = async () => {
    setSending(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/account`,
        extraParams: { prompt: "select_account" },
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in is unavailable. Please try email and password.");
    } finally {
      setSending(false);
    }
  };

  const resendVerification = async () => {
    const normalized = email.trim().toLowerCase();
    if (!normalized) {
      toast.error("Enter the email address you used to create your account.");
      return;
    }
    setSending(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: normalized,
        options: { emailRedirectTo: `${window.location.origin}/account` },
      });
      if (resendError) throw resendError;
      toast.success("If this account is awaiting verification, a new email has been requested. Check your inbox and spam folder.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't request another verification email.");
    } finally {
      setSending(false);
    }
  };

  const saveNewPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Use a password with at least 8 characters.");
      return;
    }
    setSending(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setRecoveryMode(false);
      setPassword("");
      toast.success("Your password has been updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't update your password.");
    } finally {
      setSending(false);
    }
  };

  const signOut = async () => {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) toast.error("Unable to sign out. Please try again.");
    else { setPortal(null); setSessionEmail(null); setSessionPhone(null); }
  };

  return (
    <section className="account-portal container-site w-full min-w-0 max-w-7xl overflow-x-clip py-5 text-foreground sm:py-8 lg:py-10">
      {(sessionEmail || sessionPhone || loading) && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow">CUSTOMER SELF-SERVICE</p><h1 className="display mt-2 text-3xl text-foreground md:text-4xl">Your account</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Track print jobs, view shop orders and access your documents in one place.</p></div>
          {(sessionEmail || sessionPhone) && <button type="button" onClick={() => void signOut()} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"><LogOut className="h-4 w-4" /> Sign out</button>}
        </div>
      )}

      {!sessionEmail && !sessionPhone && !loading && (
        <>
        <section aria-labelledby="phone-rewards-title" className="mx-auto mb-5 w-full max-w-3xl rounded-2xl border border-primary/20 bg-card p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Gift className="h-5 w-5" /></div>
            <div className="min-w-0">
              <p className="eyebrow">NGARA REWARDS · PHONE FIRST</p>
              <h2 id="phone-rewards-title" className="mt-1 text-xl font-extrabold">Check your points with your M-PESA number</h2>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">No email, password or separate account form needed. Verify your mobile number by SMS to see the rewards already earned on it.</p>
            </div>
          </div>
          <label className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <input type="checkbox" checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-primary" />
            <span>I confirm I am 18 or older, or I am the parent/guardian consenting to the processing of the account holder's information. <a href="/privacy" className="font-semibold underline">Privacy Policy</a>.</span>
          </label>
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
            <label className="block text-sm font-semibold">
              Kenyan mobile number
              <input type="tel" inputMode="tel" autoComplete="tel" value={rewardsPhone}
                onChange={(event) => setRewardsPhone(event.target.value)}
                disabled={rewardsOtpBusy || rewardsOtpSent} placeholder="0712 345 678" aria-label="M-PESA mobile number"
                className="mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3 text-base font-normal text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:opacity-70" />
            </label>
            {!rewardsOtpSent ? (
              <button type="button" onClick={() => void sendRewardsOtp()} disabled={rewardsOtpBusy || rewardsPhone.trim().length < 9 || !ageGuardianConfirmed}
                className="mt-auto inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                {rewardsOtpBusy ? "Sending code…" : "Send SMS code"}
              </button>
            ) : (
              <label className="block text-sm font-semibold">
                6-digit SMS code
                <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={rewardsOtp}
                  onChange={(event) => setRewardsOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter code" className="mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3 text-center text-base tracking-[0.3em] text-foreground outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
              </label>
            )}
          </div>
          {rewardsOtpSent && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={() => void verifyRewardsOtp()} disabled={rewardsOtpBusy || rewardsOtp.length !== 6}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                {rewardsOtpBusy ? "Verifying…" : "Verify & view my points"}
              </button>
              <button type="button" onClick={() => { setRewardsOtpSent(false); setRewardsOtp(""); }} disabled={rewardsOtpBusy}
                className="h-11 px-2 text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-50">Change number</button>
            </div>
          )}
          <p className="mt-3 text-xs leading-5 text-muted-foreground">Your balance is only shown after SMS verification. Standard SMS charges may apply. By continuing, you ask us to verify this number for access to its Ngara Rewards balance.</p>
        </section>
        <div className="mx-auto mt-3 grid w-full max-w-7xl items-stretch gap-5 md:mt-8 md:grid-cols-[1.04fr_0.96fr] md:gap-7">
          <div className="account-login-visual relative hidden min-h-[680px] flex-col justify-between overflow-hidden rounded-[2rem] border border-black/10 bg-black p-8 shadow-[0_24px_80px_-32px_rgba(15,23,42,0.24)] md:flex lg:p-10">
            <img
              src="/images/ngara-welcome-photo.jpg"
              alt="Creative workspace with professional design and print materials"
              className="absolute inset-0 h-full w-full object-cover opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/25 to-slate-950/85" />
            <div className="relative z-10 flex items-center gap-3 text-white">
              <img src="/icon-512.png" alt="" className="h-11 w-11 rounded-xl object-cover ring-1 ring-white/20" />
              <span className="text-sm font-extrabold tracking-tight">NGARA TECH HUB</span>
            </div>
            <div className="relative z-10 max-w-lg text-white">
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.22em] text-white/75">NGARA TECH HUB · CUSTOMER PORTAL</p>
              <h2 className="text-4xl font-black leading-tight tracking-tight lg:text-5xl">Hello!</h2>
              <p className="mt-3 text-xl font-bold leading-tight text-white">Welcome to your account.</p>
              <p className="mt-4 max-w-md text-base leading-7 text-white/85">Track your shop orders, follow printing jobs, download receipts and manage your Ngara Tech Hub purchases — all in one place.</p>
              <div className="mt-7 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">Print services</span>
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">Phone accessories</span>
                <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm">Order tracking</span>
              </div>
            </div>
          </div>
          <div className="account-login-card min-w-0 overflow-hidden rounded-[2rem] border border-black/5 bg-[#F7F9FB] text-[#101820] shadow-[0_24px_80px_-32px_rgba(15,23,42,0.18)] dark:bg-card dark:text-foreground">
            <div className="flex flex-col px-5 pb-6 pt-6 sm:px-10 sm:pb-8 sm:pt-8">
              <div className="mb-5 flex items-center justify-between">
                <Link to="/" aria-label="Ngara Tech Hub home" className="inline-flex items-center gap-3">
                  <img src="/icon-512.png" alt="" className="h-11 w-11 rounded-xl object-cover" />
                  <span className="text-sm font-extrabold tracking-tight">NGARA TECH HUB</span>
                </Link>
                <span className="rounded-full bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary">ACCOUNT PORTAL</span>
              </div>
              <div className="mx-auto mb-5 max-w-md text-center">
                <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  {authMode === "signup" ? <Package className="h-6 w-6" /> : authMode === "forgot" ? <Mail className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {authMode === "signup" ? "Create Account" : authMode === "forgot" ? "Forgot Password?" : "Log in"}
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                  {authMode === "signup" ? "Create an account to track your orders, print jobs and invoices." : authMode === "forgot" ? "Enter your email address and we'll send you a secure password reset link." : "Customers can view orders and print jobs here. Staff accounts are securely directed to the admin dashboard after sign-in."}
                </p>
              </div>
              <form onSubmit={handleAuth} className="order-2 mx-auto w-full max-w-md space-y-3">
                {authMode === "signup" && (
                  <label className="relative block">
                    <span className="sr-only">Full name</span>
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"><Package className="h-[18px] w-[18px]" /></span>
                    <input type="text" required autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Full name" className="h-14 w-full rounded-full border border-transparent bg-white pl-12 pr-5 text-sm text-[#20262D] shadow-[0_5px_18px_rgba(16,24,40,0.06)] outline-none transition placeholder:text-[#69727C] focus:border-[#4AB1EC] focus:bg-white focus:ring-4 focus:ring-[#4AB1EC]/20" />
                  </label>
                )}
                <label className="relative block">
                  <span className="sr-only">Email address</span>
                  <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                  <input id="account-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" className="h-14 w-full rounded-full border border-transparent bg-white pl-12 pr-5 text-sm text-[#20262D] shadow-[0_5px_18px_rgba(16,24,40,0.06)] outline-none transition placeholder:text-[#69727C] focus:border-[#4AB1EC] focus:bg-white focus:ring-4 focus:ring-[#4AB1EC]/20" />
                </label>
                {(authMode === "password" || authMode === "signup") && (
                  <>
                    <label className="relative block">
                      <span className="sr-only">Password</span>
                      <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <input id="account-password" type={showPassword ? "text" : "password"} required minLength={8} autoComplete={authMode === "signup" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Password (at least 8 characters)" className="h-14 w-full rounded-full border border-transparent bg-white pl-12 pr-12 text-sm text-[#20262D] shadow-[0_5px_18px_rgba(16,24,40,0.06)] outline-none transition placeholder:text-[#69727C] focus:border-[#4AB1EC] focus:bg-white focus:ring-4 focus:ring-[#4AB1EC]/20" />
                      <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">{showPassword ? <EyeOff size={19} /> : <Eye size={19} />}</button>
                    </label>
                    {authMode === "signup" && (
                      <label className="relative block">
                        <span className="sr-only">Confirm password</span>
                        <ShieldCheck className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input type={showPassword ? "text" : "password"} required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Confirm password" className="h-12 w-full rounded-xl border border-border bg-muted/50 pl-12 pr-5 text-sm outline-none transition focus:border-primary/50 focus:bg-background focus:ring-4 focus:ring-primary/10" />
                      </label>
                    )}
                  </>
                )}
                {authMode === "otp" && otpSent && (
                  <input id="account-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit email code" className="h-14 w-full rounded-full border border-transparent bg-white px-5 text-center text-sm tracking-[0.3em] text-[#20262D] shadow-[0_5px_18px_rgba(16,24,40,0.06)] outline-none focus:border-[#4AB1EC] focus:ring-4 focus:ring-[#4AB1EC]/20" />
                )}
                {verificationPending && authMode === "password" && (
                  <div className="mx-auto mt-5 max-w-md rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
                    <p className="text-sm font-semibold">Verify your email address</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">We requested a verification email for {email}. Check your inbox, spam and promotions folders. You must verify before signing in.</p>
                    <button type="button" disabled={sending} onClick={() => void resendVerification()} className="mt-3 text-sm font-bold text-primary underline-offset-4 hover:underline disabled:opacity-50">{sending ? "Requesting…" : "Resend verification email"}</button>
                  </div>
                )}
                {authMode === "password" && (
                  <div className="flex items-center justify-end px-1">
                    <button type="button" onClick={() => setAuthMode("forgot")} className="text-xs font-bold text-[#168AC5] hover:underline">Forgot password?</button>
                  </div>
                )}
                <button type="submit" disabled={sending} className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#4AB1EC] px-6 text-sm font-extrabold text-black shadow-[0_10px_22px_rgba(74,177,236,0.24)] transition hover:-translate-y-0.5 hover:bg-[#35A5E4] hover:shadow-md disabled:translate-y-0 disabled:opacity-60">
                  {sending ? "Please wait…" : authMode === "signup" ? "Create Account" : authMode === "forgot" ? "Send Reset Link" : authMode === "otp" ? (otpSent ? "Verify Code & Sign In" : "Send One-Time Code") : authMode === "magic" ? "Email Me a Sign-in Link" : "Login"}
                  {!sending && <ShieldCheck size={17} />}
                </button>
                {authMode === "signup" && <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" checked={ageGuardianConfirmed} onChange={(event) => setAgeGuardianConfirmed(event.target.checked)} required className="mt-0.5 h-4 w-4 shrink-0 accent-primary" /><span>I confirm I am 18 or older, or I am the parent/guardian creating this account and consenting to the processing of the child’s information for the requested account and services. <a href="/privacy" className="font-semibold underline">Privacy Policy</a> · <a href="/terms" className="font-semibold underline">Terms</a>.</span></label>}
              </form>
              {authMode === "password" && (
                <div className="order-1 mx-auto mt-0 w-full max-w-md">
                  <div className="relative my-5 flex items-center">
                    <div className="flex-1 border-t border-border" />
                    <span className="px-3 text-xs font-medium text-muted-foreground">OR CONTINUE WITH</span>
                    <div className="flex-1 border-t border-border" />
                  </div>
                  <button type="button" onClick={() => void handleGoogleSignIn()} disabled={sending} className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl px-3 text-sm font-medium shadow-sm transition hover:opacity-90 disabled:opacity-60" style={{ backgroundColor: "#F2F2F2", color: "#1F1F1F" }}>
                    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-[18px] w-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                    Continue with Google
                  </button>
                </div>
              )}
              {authMode === "password" && (
                <>
                  <p className="order-3 mt-5 text-center text-sm text-muted-foreground">Don't have an account?{" "}
                    <button type="button" onClick={() => { setAuthMode("signup"); setPassword(""); setConfirmPassword(""); setVerificationPending(false); }} className="font-extrabold text-[#168AC5] hover:underline">Sign up here</button>
                  </p>
                  <div className="order-4 mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                    <button type="button" onClick={() => setAuthMode("magic")} className="font-semibold hover:text-[#168AC5]">Email sign-in link</button>
                    <button type="button" onClick={() => { setAuthMode("otp"); setOtpSent(false); setOtp(""); }} className="font-semibold hover:text-primary">One-time code</button>
                  </div>
                </>
              )}
              {authMode === "signup" && (
                <p className="mt-6 text-center text-sm text-muted-foreground">Already have an account?{" "}
                  <button type="button" onClick={() => { setAuthMode("password"); setPassword(""); setConfirmPassword(""); setVerificationPending(false); }} className="font-extrabold text-primary hover:underline">Sign in here</button>
                </p>
              )}
              {authMode === "forgot" && <button type="button" onClick={() => setAuthMode("password")} className="order-4 mt-5 block w-full text-center text-sm font-bold text-primary hover:underline">Back to Login</button>}
              {(authMode === "magic" || authMode === "otp") && <button type="button" onClick={() => setAuthMode("password")} className="mt-6 block w-full text-center text-sm font-bold text-primary hover:underline">Back to Login</button>}
            </div>
            <div className="border-t bg-muted/35 px-6 py-4 text-center sm:px-10">
              <p className="text-xs leading-5 text-muted-foreground">Your account gives you access to shop orders, print job updates and invoices. Guest checkout is always available.</p>
            </div>
          </div>
          <p className="mt-5 text-center text-xs text-muted-foreground md:col-span-2">Secure customer and staff access · Ngara Tech Hub, Nairobi</p>
        </div>
        </>
      )}

      {loading && <div role="status" aria-live="polite" className="mt-6 flex min-h-36 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card/90 px-5 py-8 text-center text-sm text-muted-foreground shadow-sm sm:mt-8"><RefreshCw className="h-6 w-6 animate-spin text-[#29AEEF]" /><span className="font-medium text-foreground">Loading your account…</span><span className="text-xs">Your orders, print jobs and rewards will appear here.</span></div>}
      {error && <div role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground"><p>{error}</p><button type="button" onClick={() => void supabase.auth.getSession().then(({data}) => data.session && loadPortal(data.session.access_token))} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 font-bold text-foreground underline-offset-4 hover:bg-muted">Try again</button></div>}

      {recoveryMode && (
        <form onSubmit={saveNewPassword} className="mt-8 max-w-lg rounded-2xl border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-bold">Choose a new password</h2>
          <p className="mt-2 text-sm text-muted-foreground">Use at least 8 characters. Your password will replace the old one.</p>
          <label htmlFor="recovery-password" className="mt-4 block text-sm font-semibold">New password</label>
          <input id="recovery-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full rounded-lg border bg-background px-3 text-sm" />
          <button type="submit" disabled={sending} className="mt-4 h-11 w-full rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-60">{sending ? "Saving…" : "Update password"}</button>
        </form>
      )}

      {sessionEmail && portal && !loading && (
        <>
          <style>{`@keyframes accountPanelIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } } .account-tab-panel:not(.hidden) { animation: accountPanelIn 220ms ease-out both; }  .account-milestone-list > li { min-width: 0; } @media (max-width: 639px) { .account-milestone-list { grid-template-columns: 1fr !important; gap: .65rem; } .account-milestone-list > li > button { flex-direction: row; justify-content: flex-start; gap: .75rem; text-align: left; } .account-milestone-list > li > button > span:last-child { margin-top: 0; font-size: .75rem; line-height: 1.25rem; } .account-milestone-track > div { display: none; } } @media (prefers-reduced-motion: reduce) { .account-tab-panel:not(.hidden) { animation: none; } }`}</style>
          <div className="account-dashboard-grid mt-5 grid w-full min-w-0 gap-4 sm:mt-6 sm:gap-5 lg:grid-cols-[260px_minmax(0,1fr)] xl:gap-6">
            <aside className="account-sidebar order-2 h-fit min-w-0 overflow-hidden rounded-2xl border bg-card p-3 sm:p-4 lg:order-1 lg:sticky lg:top-6">
              <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-black text-primary">{(sessionEmail.split("@")[0]?.[0] || "C").toUpperCase()}</div>
                <div className="min-w-0"><p className="text-sm font-bold">My account</p><p className="truncate text-xs text-muted-foreground">{sessionEmail}</p></div>
              </div>
              <nav aria-label="Customer account navigation" className="account-desktop-nav mt-3 hidden gap-1 text-sm lg:grid">
                {([{id:"orders",label:"Shop orders"},{id:"prints",label:"Printing jobs"},{id:"invoices",label:"Invoices & receipts"},{id:"rewards",label:"Rewards"},{id:"settings",label:"Preferences"}] as const).map((item) => <button key={item.id} type="button" onClick={() => selectAccountTab(item.id)} aria-current={accountTab === item.id ? "page" : undefined} className={accountTab === item.id ? "account-desktop-nav-active flex items-center gap-3 rounded-lg bg-primary/10 px-3 py-2.5 text-left font-bold text-primary" : "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left font-medium text-muted-foreground hover:bg-muted hover:text-foreground"}>{item.id === "orders" ? <ShoppingBag className="h-4 w-4 shrink-0" /> : item.id === "prints" ? <Printer className="h-4 w-4 shrink-0" /> : item.id === "invoices" ? <FileText className="h-4 w-4 shrink-0" /> : item.id === "rewards" ? <Gift className="h-4 w-4 shrink-0" /> : <Settings className="h-4 w-4 shrink-0" />}{item.label}</button>)}
                <Link to="/contact" className="flex items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-muted-foreground hover:bg-muted hover:text-foreground"><Headset className="h-4 w-4 shrink-0" />Help & support</Link>
              </nav>

              <div className="mt-3 border-t pt-3"><Link to="/shop" className="flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-3 py-2.5 text-center text-sm font-bold text-primary-foreground hover:opacity-90">Continue shopping</Link></div>
            </aside>
            <div className="account-content order-1 min-w-0 space-y-4 rounded-2xl border bg-card p-3 shadow-sm sm:space-y-5 sm:p-6 lg:order-2">
              {portal.orders.filter((order) => ["paid","processing","ready_for_collection","ready_for_dispatch","shipped"].includes(order.status)).slice(0,1).map((order) => <section key={order.id} className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 shadow-sm" aria-label="Active shop order">
                <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Active order · {order.reference}</p><span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">{statusLabel[order.status] || order.status}</span></div>
                <p className="mt-1 text-sm font-bold">{order.status === "ready_for_collection" ? "Ready for pickup at Highlands Plaza" : "We’re preparing your order"}</p>
                <p className="mt-1 text-xs text-muted-foreground">{order.fulfilmentMethod === "delivery" ? "Delivery order · We’ll update you as it progresses." : "Collection: Highlands Plaza, Ngara, opposite Qwetu Parklands."}</p>
                <div className="mt-3 flex flex-wrap gap-2"><a href={BUSINESS.directions} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-xs font-bold hover:bg-background">View directions</a><a href={waLink("Hello Ngara Tech Hub, please assist me with order " + order.reference + ".")} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-xs font-bold hover:bg-background">WhatsApp shop</a>{order.invoiceUrl && <a href={order.invoiceUrl} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-xs font-bold hover:bg-background">Download invoice</a>}{order.receiptUrls[0]?.url && <a href={order.receiptUrls[0].url} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-xs font-bold hover:bg-background">M-PESA receipt</a>}</div>
              </section>)}
              <nav aria-label="Customer account sections" className="account-mobile-tabs sticky top-2 z-30 -mx-1 flex max-w-full gap-2 overflow-x-auto overscroll-x-contain rounded-xl border bg-card/95 p-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-card/85 lg:hidden">
                {([{id:"orders",label:"Orders",count:portal.orders.length},{id:"prints",label:"Print jobs",count:portal.printJobs.length},{id:"invoices",label:"Invoices",count:portal.orders.filter((order) => Boolean(order.invoiceUrl) || order.receiptUrls.length > 0).length},{id:"rewards",label:"Points",count:portal.loyalty.available?portal.loyalty.balance:null},{id:"settings",label:"Preferences",count:null}] as const).map((tab) => <button key={tab.id} type="button" onClick={() => selectAccountTab(tab.id)} aria-current={accountTab===tab.id ? "page" : undefined} className={`account-mobile-tab flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold transition ${accountTab===tab.id?"account-mobile-tab-active bg-primary text-primary-foreground":"bg-muted text-muted-foreground"}`}>{tab.id === "orders" ? <ShoppingBag className="h-3.5 w-3.5" /> : tab.id === "prints" ? <Printer className="h-3.5 w-3.5" /> : tab.id === "invoices" ? <FileText className="h-3.5 w-3.5" /> : tab.id === "rewards" ? <Gift className="h-3.5 w-3.5" /> : <Settings className="h-3.5 w-3.5" />}{tab.label}{tab.count!==null? ` (${tab.count})`:""}</button>)}
              </nav>
              <section id="account-overview" className="flex min-w-0 items-center justify-between gap-3 rounded-xl border bg-card px-3 py-2.5 sm:px-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-black text-primary">{(sessionEmail.split("@")[0]?.slice(0, 2) || "C").toUpperCase()}</div>
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{portal.email ?? portal.phone ?? sessionPhone ?? sessionEmail}</p><p className="text-[11px] text-emerald-700 dark:text-emerald-400">{portal.phone && !portal.email ? "Verified mobile number" : "Verified customer"}</p></div>
                </div>
                {portal.loyalty.available && <div className="shrink-0 rounded-lg bg-primary/5 px-2.5 py-1.5 text-right"><p className="text-[10px] font-semibold text-muted-foreground">Rewards</p><p className="text-sm font-extrabold text-primary">{portal.loyalty.balance.toLocaleString("en-KE")} pts</p></div>}
              </section>
          <div className="min-w-0 space-y-5">
            <section id="shop-orders" className={`min-w-0 account-tab-panel rounded-xl px-1 py-2 sm:px-2 sm:py-3 ${accountTab === "orders" ? "block" : "hidden"}`}>
              <div className="mb-4 flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"><h2 className="text-xl font-bold">Shop orders</h2><div className="flex max-w-full flex-wrap gap-1 rounded-xl bg-muted p-1" aria-label="Filter shop orders">{([{id:"all",label:"All"},{id:"active",label:"In progress"},{id:"ready",label:"Ready for pickup"},{id:"completed",label:"Completed"}] as const).map((filter) => <button key={filter.id} type="button" onClick={() => setShopFilter(filter.id)} aria-pressed={shopFilter === filter.id} className={shopFilter === filter.id ? "rounded-lg bg-background px-3 py-1.5 text-xs font-bold shadow-sm" : "rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"}>{filter.label}<span className="ml-1 tabular-nums">{portal.orders.filter((order) => filter.id === "all" || (filter.id === "ready" ? ["ready_for_collection","ready_for_dispatch"].includes(order.status) : filter.id === "completed" ? ["delivered","completed"].includes(order.status) : ["pending_payment","paid","processing","shipped"].includes(order.status))).length}</span></button>)}</div></div>
              {portal.orders.length === 0 ? <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">No shop orders yet. <Link to="/shop" className="ml-1 font-bold text-primary underline">Browse phone accessories</Link> to find chargers, cases and screen protectors.</div> : <div className="space-y-4">{portal.orders.filter((order) => shopFilter === "all" || (shopFilter === "ready" ? ["ready_for_collection","ready_for_dispatch"].includes(order.status) : shopFilter === "completed" ? ["delivered","completed"].includes(order.status) : ["pending_payment","paid","processing","shipped"].includes(order.status))).length > 0 ? portal.orders.filter((order) => shopFilter === "all" || (shopFilter === "ready" ? ["ready_for_collection","ready_for_dispatch"].includes(order.status) : shopFilter === "completed" ? ["delivered","completed"].includes(order.status) : ["pending_payment","paid","processing","shipped"].includes(order.status))).map((order: PortalOrder) => <ShopOrderCard key={order.id} order={order} />) : <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No {shopFilter === "active" ? "in progress" : shopFilter === "ready" ? "ready for pickup" : shopFilter} orders to show.</p>}</div>}
            </section>
            <section id="print-jobs" className={`min-w-0 account-tab-panel rounded-xl px-1 py-2 sm:px-2 sm:py-3 ${accountTab === "prints" ? "block" : "hidden"}`}>
              <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">Print jobs</h2><span className="text-xs text-muted-foreground">{portal.printJobs.length} found</span></div>
              {portal.printJobs.length === 0 ? <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">No print jobs yet. <Link to="/services" className="ml-1 font-bold text-primary underline">Explore printing services</Link> or <a href={waLink("Hello Ngara Tech Hub, I would like help placing a print order.")} target="_blank" rel="noreferrer" className="font-bold text-primary underline">message us on WhatsApp</a>.</div> : <div className="space-y-4">{portal.printJobs.map((job: PrintJob) => <PrintJobCard key={job.id} job={job} />)}</div>}
            </section>
            </div>

          
          <section id="invoices" className={`min-w-0 account-tab-panel rounded-xl px-1 py-2 sm:px-2 sm:py-3 ${accountTab === "invoices" ? "block" : "hidden"}`}>
            <div className="mb-4"><p className="eyebrow">YOUR DOCUMENTS</p><h2 className="mt-1 text-xl font-extrabold">Invoices & receipts</h2><p className="mt-1 text-sm text-muted-foreground">Find and download invoices and M-PESA receipts for your shop orders.</p></div>
            {portal.orders.filter((order) => Boolean(order.invoiceUrl) || order.receiptUrls.length > 0).length === 0 ? <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Your invoices and payment receipts will appear here when they are available for an order.</div> : <div className="divide-y rounded-xl border">{portal.orders.filter((order) => Boolean(order.invoiceUrl) || order.receiptUrls.length > 0).map((order) => <div key={order.id} className="flex min-w-0 flex-col items-start gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4"><div className="min-w-0"><p className="text-sm font-bold">Order {order.reference}</p><p className="mt-1 text-xs text-muted-foreground">{date(order.createdAt)} · {money(order.amountKes)}</p></div><div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">{order.invoiceUrl && <a href={order.invoiceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"><FileText className="h-3.5 w-3.5" /> Invoice PDF</a>}{order.receiptUrls.map((receipt, index) => <a key={receipt.receipt || index} href={receipt.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted"><ArrowDownToLine className="h-3.5 w-3.5" /> M-PESA receipt</a>)}<a href={"https://wa.me/?text=" + encodeURIComponent(["Ngara Tech Hub order " + order.reference, order.invoiceUrl ? "Invoice: " + order.invoiceUrl : "", ...order.receiptUrls.map((receipt) => "M-PESA receipt: " + receipt.url)].filter(Boolean).join("\n"))} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Share on WhatsApp</a><a href={waLink("Hello Ngara Tech Hub, please help me with the invoice or payment receipt for order " + order.reference + ".")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Get help</a></div></div>)}</div>}
          </section>
          <section id="rewards" className={`min-w-0 account-tab-panel rounded-xl px-1 py-2 sm:px-2 sm:py-3 ${accountTab === "rewards" ? "block" : "hidden"}`}>
            <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="min-w-0"><p className="eyebrow">NGARA REWARDS</p><h2 className="mt-1 text-xl font-extrabold">Your loyalty points</h2><p className="mt-1 text-sm text-muted-foreground">Earn 1 point for every KES 100 spent on paid shop orders. Every 10 points are worth KES 1 off your next eligible checkout.</p></div>
{portal.loyalty.available ? (
                <div className="w-full rounded-xl bg-muted/50 px-4 py-3 text-left shadow-sm sm:w-auto sm:text-right"><p className="text-xs font-semibold text-muted-foreground">Available balance</p><p className="text-3xl font-black text-primary">{portal.loyalty.balance.toLocaleString("en-KE")} <span className="text-sm">pts</span></p><p className="mt-1 text-sm font-semibold text-primary">KES {(portal.loyalty.balance / 10).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} reward value</p></div>
              ) : (
                <p role="status" className="max-w-xs rounded-lg border border-border bg-card px-4 py-3 text-xs text-muted-foreground">Rewards are temporarily unavailable. Your orders and print jobs are still available below.</p>
              )}
            </div>
            {portal.loyalty.history.length > 0 && <div className="mt-5 border-t pt-4"><h3 className="text-sm font-bold">Recent rewards activity</h3><ul className="mt-2 divide-y">{portal.loyalty.history.slice(0, 8).map((entry: LoyaltyEntry, index: number) => <li key={entry.orderReference ?? entry.createdAt + index} className="flex items-center justify-between gap-3 py-2 text-sm"><div><p className="font-medium">{entry.reason === "paid_order_earn" ? "Points earned" : entry.reason === "checkout_redeem" ? "Points redeemed" : entry.reason === "checkout_redeem_refund" ? "Points returned" : "Rewards adjustment"}</p><p className="text-xs text-muted-foreground">{date(entry.createdAt)}{entry.orderReference ? " · Order " + entry.orderReference : ""}</p></div><span className={entry.points > 0 ? "font-bold text-emerald-700" : "font-bold text-foreground"}>{entry.points > 0 ? "+" : ""}{entry.points} pts</span></li>)}</ul></div>}
            <p className="mt-3 text-xs text-muted-foreground">Points are added after payment is confirmed. Redeemed points are returned automatically if an eligible checkout fails or is cancelled.</p>
          </section>
          <section className={`account-tab-panel rounded-xl px-1 py-2 sm:px-2 sm:py-3 ${accountTab === "settings" ? "block" : "hidden"}`}>
            <p className="eyebrow">SHARE THE LOVE</p>
            <h2 className="mt-1 text-xl font-extrabold">Invite a friend to Ngara Tech Hub</h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Share your personal link. When a friend creates an account through it and makes their first qualifying paid shop purchase of KES 500 or more, you receive 100 points (KES 10) and they receive 50 points (KES 5).</p>
            {referralCode ? <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input readOnly aria-label="Your referral link" value={"https://www.ngaratech.co.ke/account?ref=" + referralCode} className="h-11 min-w-0 flex-1 rounded-lg border bg-muted/30 px-3 text-sm" />
              <button type="button" onClick={async () => { const link = "https://www.ngaratech.co.ke/account?ref=" + referralCode; try { await navigator.clipboard.writeText(link); toast.success("Referral link copied."); } catch { toast.error("Could not copy the link. Please copy it manually."); } }} className="h-11 rounded-lg border px-4 text-sm font-semibold hover:bg-muted">Copy link</button>
              <a href={"https://wa.me/?text=" + encodeURIComponent("Join me at Ngara Tech Hub and shop phone accessories or printing. Create your account here: https://www.ngaratech.co.ke/account?ref=" + referralCode)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center rounded-lg bg-[#25D366] px-4 text-sm font-bold text-white">Share on WhatsApp</a>
            </div> : referralNeedsVerification ? <p role="status" className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">Please verify the mobile number on your customer account to unlock your referral link.</p> : referralLoading ? <p role="status" className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><RefreshCw className="h-4 w-4 animate-spin" /> Preparing your referral link…</p> : referralError ? <div role="alert" className="mt-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"><p>{referralError}</p><button type="button" onClick={async () => { setReferralLoading(true); setReferralError(""); try { const { data } = await supabase.auth.getSession(); const accessToken = data.session?.access_token; if (!accessToken) throw new Error("Please sign in again."); const referral = await getMyReferralCode({ data: {}, headers: { Authorization: "Bearer " + accessToken } }); setReferralCode(referral.code); } catch (cause) { setReferralError(cause instanceof Error ? cause.message : "We couldn't prepare your referral link. Please try again."); } finally { setReferralLoading(false); } }} disabled={referralLoading} className="mt-2 inline-flex items-center gap-2 font-bold text-primary underline disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" /> Retry</button></div> : <p className="mt-3 text-sm text-muted-foreground">Your referral link is not available right now.</p>}
            {referralNotice && <p role="status" className="mt-3 rounded-lg bg-primary/5 p-3 text-sm">{referralNotice}</p>}
          </section>
          <section id="account-preferences" className={`min-w-0 account-tab-panel rounded-xl px-1 py-2 sm:px-2 sm:py-3 ${accountTab === "settings" ? "block" : "hidden"}`}>
            <div className="mb-6 rounded-xl border bg-card p-4">
              <p className="eyebrow">ACCOUNT SECURITY</p>
              <h2 className="mt-1 text-lg font-extrabold">Verify your mobile number</h2>
              <p className="mt-1 text-sm text-muted-foreground">A verified mobile number protects your Ngara Rewards balance and referral rewards. Use the same number at M-PESA checkout.</p>
              {portal.phone && portal.phone === accountPhone && !referralNeedsVerification ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm font-semibold text-emerald-700"><ShieldCheck className="h-4 w-4" /> {accountPhone} · Verified</p>
              ) : (
                <div className="mt-3 grid max-w-md gap-2">
                  <label className="text-sm font-medium">Kenyan mobile number
                    <input type="tel" value={accountPhone} onChange={(event) => setAccountPhone(event.target.value)} placeholder="0712 345 678" className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3" />
                  </label>
                  {!phoneVerificationSent ? (
                    <button type="button" disabled={phoneVerificationBusy || accountPhone.trim().length < 9} onClick={() => void sendAccountPhoneVerification()} className="h-11 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{phoneVerificationBusy ? "Sending code…" : "Send SMS verification code"}</button>
                  ) : (
                    <>
                      <label className="text-sm font-medium">SMS verification code
                        <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={phoneOtp} onChange={(event) => setPhoneOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" className="mt-1.5 h-11 w-full rounded-lg border bg-background px-3" />
                      </label>
                      <button type="button" disabled={phoneVerificationBusy || phoneOtp.length !== 6} onClick={() => void confirmAccountPhoneVerification()} className="h-11 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{phoneVerificationBusy ? "Verifying…" : "Verify mobile number"}</button>
                    </>
                  )}
                </div>
              )}
            </div>
            <p className="eyebrow">WHATSAPP UPDATES</p>
            <h2 className="mt-1 text-xl font-extrabold">Choose whether we can send you offers</h2>
            <p className="mt-2 text-sm text-muted-foreground">Opt in to occasional product offers and relevant shop updates from Ngara Tech Hub on WhatsApp. This is optional and separate from order and delivery messages.</p>
            <label className="mt-4 flex items-start gap-3 text-sm"><input type="checkbox" checked={whatsAppOptIn} onChange={(event) => setWhatsAppOptIn(event.target.checked)} className="mt-0.5 h-4 w-4 accent-primary" /><span>I agree to receive occasional marketing messages from Ngara Tech Hub on WhatsApp. I can opt out at any time.</span></label>
            {whatsAppOptIn && <label className="mt-3 block text-sm font-medium">WhatsApp mobile number<input type="tel" value={whatsAppPhone} onChange={(event) => setWhatsAppPhone(event.target.value)} placeholder="0712 345 678" className="mt-1.5 h-11 w-full max-w-sm rounded-lg border bg-background px-3" /></label>}
            <button type="button" disabled={whatsAppSaving} onClick={async () => { setWhatsAppSaving(true); try { const session = await supabase.auth.getSession(); const accessToken = session.data.session?.access_token; if (!accessToken) throw new Error("Please sign in again."); const saved = await saveMyWhatsAppConsent({ data: { optedIn: whatsAppOptIn, phone: whatsAppPhone }, headers: { Authorization: "Bearer " + accessToken } }); setWhatsAppPhone(saved.phone); setWhatsAppOptIn(saved.optedIn); toast.success(saved.optedIn ? "WhatsApp marketing consent saved." : "WhatsApp marketing messages turned off."); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not save your preference."); } finally { setWhatsAppSaving(false); } }} className="mt-4 rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60">{whatsAppSaving ? "Saving…" : "Save WhatsApp preference"}</button>
            <div className="mt-8 border-t pt-6">
              <p className="eyebrow">YOUR DATA RIGHTS</p>
              <h2 className="mt-1 text-xl font-extrabold">Request access, correction or deletion</h2>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Submit a request about personal information linked to this signed-in account. We may contact you to verify your identity. Deletion is subject to records we must retain by law and does not automatically cancel orders or erase legally required payment records.</p>
              <form className="mt-4 grid max-w-2xl gap-3" onSubmit={async (event) => {
                event.preventDefault(); setPrivacyRequestSaving(true);
                try {
                  const session = await supabase.auth.getSession(); const accessToken = session.data.session?.access_token;
                  if (!accessToken) throw new Error("Please sign in again.");
                  await submitPrivacyRequest({ data: { requestType: privacyRequestType, details: privacyRequestDetails }, headers: { Authorization: "Bearer " + accessToken } });
                  setPrivacyRequestDetails("");
                  setPrivacyRequests(await getMyPrivacyRequests({ headers: { Authorization: "Bearer " + accessToken } }));
                  toast.success("Your privacy request has been submitted securely.");
                } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Could not submit your request."); }
                finally { setPrivacyRequestSaving(false); }
              }}>
                <label className="grid gap-1 text-sm font-medium">Request type
                  <select value={privacyRequestType} onChange={(event) => setPrivacyRequestType(event.target.value as typeof privacyRequestType)} className="h-11 rounded-lg border bg-background px-3">
                    <option value="access">Access my data</option><option value="correction">Correct my data</option><option value="deletion">Delete my data</option><option value="restriction">Restrict processing</option><option value="objection">Object to processing</option><option value="portability">Receive a copy / portability</option><option value="consent_withdrawal">Withdraw consent</option><option value="other">Other privacy request</option>
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-medium">Tell us what you need
                  <textarea value={privacyRequestDetails} onChange={(event) => setPrivacyRequestDetails(event.target.value)} required minLength={10} maxLength={2000} rows={4} placeholder="Describe the information or processing your request concerns…" className="rounded-lg border bg-background px-3 py-2 text-sm" />
                </label>
                <button type="submit" disabled={privacyRequestSaving || privacyRequestDetails.trim().length < 10} className="h-11 w-fit rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{privacyRequestSaving ? "Submitting…" : "Submit privacy request"}</button>
              </form>
              <div className="mt-5 space-y-2">
                <h3 className="text-sm font-bold">Your recent privacy requests</h3>
                {privacyRequests.length ? privacyRequests.map((request) => <article key={request.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2"><strong className="capitalize">{request.request_type.replaceAll("_", " ")}</strong><span className="rounded-full bg-muted px-2 py-1 text-xs font-semibold">{request.status.replaceAll("_", " ")}</span></div>
                  <p className="mt-1 text-xs text-muted-foreground">Submitted {new Date(request.created_at).toLocaleDateString("en-KE")}{request.updated_at ? ` · Updated ${new Date(request.updated_at).toLocaleDateString("en-KE")}` : ""}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{request.details}</p>
                  {request.status === "identity_verification_required" && <div role="alert" className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    <p className="font-bold text-amber-900 dark:text-amber-200">Action required: identity verification needed</p>
                    <p className="mt-1 text-amber-900/90 dark:text-amber-100/90">To protect your personal data, we need to verify your identity before processing this request. Please follow the shop’s instructions below or contact us from your registered email address or verified phone number.</p>
                    <a href={waLink("Hello Ngara Tech Hub, I am following up on my privacy request and need help with identity verification.")} target="_blank" rel="noreferrer" className="mt-2 inline-flex font-bold text-amber-900 underline dark:text-amber-200">Contact Ngara Tech Hub on WhatsApp</a>
                  </div>}
                  {request.admin_notes && <div className="mt-3 rounded-lg border bg-muted/40 p-3">
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Note from Ngara Tech Hub</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{request.admin_notes}</p>
                  </div>}
                  {request.status === "completed" && ["access", "portability"].includes(request.request_type) && !request.export_generated_at && <div role="status" className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                    <p className="text-sm font-bold">Your request is marked complete, but your download is not ready</p>
                    <p className="mt-1 text-xs text-muted-foreground">Ngara Tech Hub still needs to generate and attach your secure data package. Please contact us and quote this request reference: {request.id.slice(0, 8).toUpperCase()}.</p>
                  </div>}
                  {request.status === "completed" && request.export_generated_at && ["access", "portability"].includes(request.request_type) && <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
                    <p className="text-sm font-bold">Your data report is ready</p>
                    <p className="mt-1 text-xs text-muted-foreground">Generated {new Date(request.export_generated_at).toLocaleDateString("en-KE")}. Downloads are checked against your signed-in account and the current request status each time.</p>
                    <button type="button" onClick={async (event) => { const button = event.currentTarget; button.disabled = true; try { const session = await supabase.auth.getSession(); const accessToken = session.data.session?.access_token; if (!accessToken) throw new Error("Please sign in again."); const response = await fetch("/api/account/privacy-export?requestId=" + encodeURIComponent(request.id), { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" }); if (!response.ok) throw new Error(response.status === 404 ? "This data package is no longer available. Contact Ngara Tech Hub if you need a new copy." : "Your data report could not be downloaded. Please sign in again and retry."); const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = objectUrl; link.download = "ngara-tech-hub-my-data.json"; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(objectUrl); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Your data report could not be downloaded."); } finally { button.disabled = false; } }} className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"><ArrowDownToLine className="h-4 w-4" /> Download my data report</button>
                  </div>}
                </article>) : <p className="text-xs text-muted-foreground">No privacy requests submitted.</p>}
              </div>
            </div>
          </section>

          </div>
        </div>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm">
        <p className="text-muted-foreground">Prefer to order as a guest? You can still shop and check out without signing in.</p>
        <Link to="/shop" className="font-bold text-primary hover:underline">Continue shopping</Link>
      </div>
    </section>
  );
}

function ShopOrderCard({ order }: { order: PortalOrder }) {
  const { add, setOpen } = useCart();
  const items = (Array.isArray(order.items) ? order.items : []) as Array<{ name?: string; quantity?: number } | null>;
  return <article className="rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs text-muted-foreground">Order {order.reference}</p><p className="mt-1 font-bold">{money(order.amountKes)}</p></div><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{statusLabel[order.status] || order.status}</span></div>
    <p className="mt-2 text-xs text-muted-foreground">{date(order.createdAt)} · {order.fulfilmentMethod === "delivery" ? "Delivery" : "Shop collection"}</p>
    <OrderProgress status={order.status} delivery={order.fulfilmentMethod === "delivery"} />
    <ul className="mt-3 space-y-1 text-sm">{items.slice(0, 4).map((item, index) => <li key={index} className="text-muted-foreground">{item?.name || "Item"} × {item?.quantity || 1}</li>)}</ul>
    <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:flex-wrap">
      {order.invoiceUrl && <a href={order.invoiceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted"><ArrowDownToLine className="h-3.5 w-3.5" /> Invoice PDF</a>}
      {order.receiptUrls.map((receipt, index) => <a key={receipt.receipt || index} href={receipt.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted"><ArrowDownToLine className="h-3.5 w-3.5" /> M-PESA receipt</a>)}
      <a href={waLink(`Hello Ngara Tech Hub, I need help with shop order ${order.reference}. Please assist.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Warranty / order help</a>
      {order.reorderItems.length > 0 ? <button type="button" onClick={() => { order.reorderItems.forEach(({ qty, ...item }) => add(item, qty)); setOpen(true); toast.success("Available items added to your cart."); }} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Add again ({order.reorderItems.length})</button> : <Link to="/shop" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Browse shop</Link>}
    </div>
  </article>;
}

function PrintJobCard({ job }: { job: PrintJob }) {
  const downloadArtwork = async (file: PrintJob["attachments"][number]) => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error("Please sign in again to download your artwork.");
      const query = new URLSearchParams({ orderId: job.id, path: file.path });
      const response = await fetch(`/api/account/print-files?${query.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) throw new Error(response.status === 403 ? "This artwork does not belong to your signed-in account." : "The artwork could not be downloaded. Please try again.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = file.name || "print-artwork";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The artwork could not be downloaded.");
    }
  };
  return <article className="rounded-xl border bg-card p-4">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><p className="text-xs text-muted-foreground">Print reference {job.reference}</p><p className="mt-1 font-bold">{job.service}</p></div><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{printStatusLabel[job.status] || job.status}</span></div>
    <p className="mt-2 text-xs text-muted-foreground">Submitted {date(job.createdAt)} · Updated {date(job.updatedAt || job.createdAt)}</p>
    <PrintJobProgress status={job.status} />
    {job.details && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{job.details}</p>}
    {job.quoteKes !== null && job.quoteKes !== undefined && <div className="mt-3 rounded-lg bg-muted/50 p-3 text-sm"><div className="flex justify-between"><span className="text-muted-foreground">Quote</span><strong>{money(job.quoteKes)}</strong></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Deposit recorded</span><strong>{money(job.depositKes)}</strong></div><div className="mt-1 flex justify-between"><span className="text-muted-foreground">Balance</span><strong>{money(Math.max(0, job.quoteKes - (job.depositKes || 0)))}</strong></div></div>}
    {job.attachments.length > 0 && <div className="mt-3 border-t pt-3"><p className="mb-2 text-xs font-bold">Your artwork</p><div className="space-y-2">{job.attachments.map((file, index) => <button key={index} type="button" onClick={() => void downloadArtwork(file)} className="flex w-full items-center justify-between gap-2 text-left text-xs font-medium text-primary hover:underline"><span className="truncate">{file.name}</span><ArrowDownToLine className="h-4 w-4 shrink-0" /></button>)}</div><p className="mt-2 text-[11px] text-muted-foreground">Downloads are streamed only after checking your signed-in account and print-order ownership.</p></div>}
    <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:flex-wrap"><a href={waLink(`Hello Ngara Tech Hub, I have a question about print job ${job.reference} (${job.service}). Please assist.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Ask about this job</a><a href={waLink(`Hello Ngara Tech Hub, I would like to repeat print job ${job.reference} (${job.service}). Please confirm the current price and timeline. I can re-send the artwork if needed.`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">Repeat this print job</a></div>
  </article>;
}