import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import { wrappedPeriod, wrappedSeason, nairobiYear } from "@/lib/wrapped-year";

const EMPTY = z.object({});
const PAID = ["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"];

function phoneValues(phone: string | null) {
  if (!phone) return [];
  const local = "0" + phone.slice(3);
  const spaced = local.slice(0, 4) + " " + local.slice(4, 7) + " " + local.slice(7);
  return [...new Set([phone, "+" + phone, local, spaced, phone.slice(3)])];
}

function pagesFromItems(items: unknown) {
  if (!Array.isArray(items)) return 0;
  return items.reduce((sum, raw) => {
    if (!raw || typeof raw !== "object") return sum;
    const item = raw as Record<string, unknown>;
    const bulk = item["bulkDetails"] as { job?: { documents?: Array<{ pages?: number; copies?: number }> } } | undefined;
    if (bulk?.job?.documents?.length) return sum + bulk.job.documents.reduce((n, doc) => n + Math.max(0, Number(doc.pages) || 0) * Math.max(0, Number(doc.copies) || 0), 0);
    const qty = Math.max(0, Number(item["quantity"]) || 0);
    const unit = String(item["unit"] ?? "").toLowerCase();
    return sum + (unit.includes("page") || unit.includes("copy") ? qty : 0);
  }, 0);
}


function activityInsights(rows: Array<{ created_at: string }>) {
  const monthLabels = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(new Date(Date.UTC(2026, i, 1))));
  const monthly = new Map(monthLabels.map(month => [month, 0]));
  const weekdays = new Map<string, number>();
  const hours = new Map<number, number>();
  const activeDays = new Set<string>();
  for (const row of rows) {
    const date = new Date(row.created_at);
    const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(date);
    monthly.set(month, (monthly.get(month) ?? 0) + 1);
    const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "Africa/Nairobi" }).format(date);
    weekdays.set(weekday, (weekdays.get(weekday) ?? 0) + 1);
    const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Africa/Nairobi" }).formatToParts(date);
    const hour = Number(parts.find(part => part.type === "hour")?.value ?? 0);
    hours.set(hour, (hours.get(hour) ?? 0) + 1);
    activeDays.add(new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(date));
  }
  const busiestHour = [...hours.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const orderingVibe = busiestHour === null ? "Still to discover" : busiestHour >= 5 && busiestHour < 11 ? "Early Bird" : busiestHour >= 11 && busiestHour < 17 ? "Midday Hustler" : "Night-Owl Creator";
  const ordered = [...rows].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  return {
    monthly: [...monthly.entries()],
    busiestDay: [...weekdays.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    orderingVibe,
    firstActivityAt: ordered[0]?.created_at ?? null,
    latestActivityAt: ordered.at(-1)?.created_at ?? null,
    activeDays: activeDays.size,
  };
}

function topThreeServices(orders: Array<{ items: unknown }>, prints: Array<{ service: string | null }>) {
  const counts = new Map<string, number>();
  for (const row of prints) {
    const name = String(row.service ?? "Printing").trim();
    if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  for (const row of orders) {
    if (!Array.isArray(row.items)) continue;
    for (const raw of row.items) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const name = String(item["name"] ?? item["title"] ?? item["product_name"] ?? "").trim();
      if (name) counts.set(name, (counts.get(name) ?? 0) + Math.max(1, Number(item["quantity"]) || 1));
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, count]) => ({ name, count }));
}

export const getNgaraWrapped = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY.parse(input))
  .handler(async ({ context }) => {
    if (wrappedSeason() === null) return { available: false as const, year: nairobiYear() };
    const { year, start, end } = wrappedPeriod();
    const { data: auth, error: authError } = await context.supabase.auth.getUser();
    const user = auth?.user;
    if (authError || !user || user.is_anonymous) throw new Error("Sign in to open your Ngara Tech Hub Wrapped.");
    const email = user.email && user.email_confirmed_at ? user.email.trim().toLowerCase() : null;
    let phone: string | null = null;
    if (user.phone && user.phone_confirmed_at) {
      try { phone = normalizeKenyanPhone(user.phone); } catch { phone = null; }
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!phone && user.id) {
      const { data: verified } = await (supabaseAdmin as any).from("customer_phone_verifications")
        .select("phone").eq("user_id", user.id).eq("status", "verified")
        .order("verified_at", { ascending: false }).limit(1).maybeSingle();
      if (verified?.phone) { try { phone = normalizeKenyanPhone(verified.phone); } catch { phone = null; } }
    }
    if (!email && !phone) return { year, brand: "Ngara Tech Hub", verificationRequired: true as const, email: user.email ?? null };

    const shopQuery = supabaseAdmin.from("orders")
      .select("id,status,amount_kes,items,created_at")
      .in("status", PAID).gte("created_at", start).lt("created_at", end)
      .order("created_at", { ascending: false }).limit(5000);
    const shopQueries = [
      ...(email ? [shopQuery.eq("customer_email", email)] : []),
      ...(phone ? [supabaseAdmin.from("orders").select("id,status,amount_kes,items,created_at")
        .in("status", PAID).gte("created_at", start).lt("created_at", end)
        .in("customer_phone", phoneValues(phone)).order("created_at", { ascending: false }).limit(5000)] : []),
    ];
    const [shopResults, printResult] = await Promise.all([
      Promise.all(shopQueries),
      email ? supabaseAdmin.from("enquiries")
        .select("id,service,print_status,deposit_kes,created_at")
        .eq("kind", "print_order").eq("email", email)
        .gte("created_at", start).lt("created_at", end)
        .order("created_at", { ascending: false }).limit(1000)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const shopError = shopResults.find(result => result.error)?.error;
    if (shopError || printResult.error) throw new Error(`Your ${year} Ngara order history is temporarily unavailable. Please try again.`);
    const orders = [...new Map(shopResults.flatMap(result => result.data ?? []).map(row => [row.id, row] as const)).values()];
    const prints = printResult.data ?? [];
    const activityRows = [...orders, ...prints].map(row => ({ created_at: row.created_at }));
    const insights = activityInsights(activityRows);
    const monthly = insights.monthly;
    const personal = {
      ...insights,
      topThree: topThreeServices(orders, prints),
      busiestMonth: [...monthly].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      orders: orders.length + prints.length,
      shopOrders: orders.length,
      printJobs: prints.length,
      pages: orders.reduce((sum, row) => sum + pagesFromItems(row.items), 0),
      spentKes: orders.reduce((sum, row) => sum + Number(row.amount_kes ?? 0), 0) + prints.reduce((sum, row) => sum + Math.max(0, Number(row.deposit_kes ?? 0)), 0),
      favouriteService: [...prints.reduce((map, row) => {
        const key = String(row.service ?? "Printing");
        map.set(key, (map.get(key) ?? 0) + 1);
        return map;
      }, new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      latestOrderAt: insights.latestActivityAt,
    };
    const { data: adminResult, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    const isAdmin = !roleError && adminResult === true;
    if (!isAdmin) return { year, brand: "Ngara Tech Hub", personal, isAdmin: false };

    const { data: allOrders, error: allOrdersError } = await supabaseAdmin.from("orders")
      .select("id,status,amount_kes,items,created_at,customer_email,customer_phone")
      .in("status", PAID).gte("created_at", start).lt("created_at", end)
      .order("created_at", { ascending: false }).limit(10000);
    const { data: allPrints, error: allPrintsError } = await supabaseAdmin.from("enquiries")
      .select("id,service,print_status,deposit_kes,created_at,email")
      .eq("kind", "print_order").gte("created_at", start).lt("created_at", end)
      .order("created_at", { ascending: false }).limit(5000);
    if (allOrdersError || allPrintsError) throw new Error("The private Ngara business recap could not be loaded.");
    const businessOrders = allOrders ?? [];
    const businessPrints = allPrints ?? [];
    const months = new Map<string, number>();
    for (const row of [...businessOrders, ...businessPrints]) {
      const month = new Intl.DateTimeFormat("en", { month: "short", timeZone: "Africa/Nairobi" }).format(new Date(row.created_at));
      months.set(month, (months.get(month) ?? 0) + 1);
    }
    const customers = new Set([
      ...businessOrders.map(row => row.customer_email?.toLowerCase() || row.customer_phone).filter(Boolean),
      ...businessPrints.map(row => row.email?.toLowerCase()).filter(Boolean),
    ]);
    return {
      year, brand: "Ngara Tech Hub", personal, isAdmin: true,
      business: {
        orders: businessOrders.length + businessPrints.length,
        shopOrders: businessOrders.length,
        printJobs: businessPrints.length,
        pages: businessOrders.reduce((sum, row) => sum + pagesFromItems(row.items), 0),
        collectedKes: businessOrders.reduce((sum, row) => sum + Number(row.amount_kes ?? 0), 0) + businessPrints.reduce((sum, row) => sum + Math.max(0, Number(row.deposit_kes ?? 0)), 0),
        customers: customers.size,
        monthly: [...months.entries()],
        busiestMonth: [...months.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
        dataNote: businessOrders.length >= 10000 || businessPrints.length >= 5000 ? "Business totals are capped at the latest records." : null,
      },
    };
  });
