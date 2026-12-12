import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getAdminLoyaltySummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId, _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("You don't have permission to view loyalty rewards.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ledger, error } = await supabaseAdmin.from("loyalty_points_ledger")
      .select("customer_email,customer_phone,points,reason,created_at").order("created_at", { ascending: false }).limit(10000);
    if (error) throw new Error("We couldn't load loyalty rewards. Please refresh and try again.");

    const customers = new Map<string, { email: string; phone: string | null; balance: number; earned: number; redeemed: number; activity: number; lastActivity: string }>();
    for (const row of ledger ?? []) {
      const email = String(row.customer_email ?? "").trim().toLowerCase();
      const phone = String(row.customer_phone ?? "").trim() || null;
      // Phone is the primary customer key. Email-only legacy entries remain
      // visible under their email until an unambiguous phone link exists.
      const key = phone ?? email;
      if (!key) continue;
      const entry = customers.get(key) ?? { email, phone, balance: 0, earned: 0, redeemed: 0, activity: 0, lastActivity: row.created_at };
      if (!entry.email && email) entry.email = email;
      if (!entry.phone && phone) entry.phone = phone;
      const points = Number(row.points ?? 0);
      entry.balance += points;
      if (points > 0 && row.reason === "paid_order_earn") entry.earned += points;
      if (points < 0 && row.reason === "checkout_redeem") entry.redeemed += Math.abs(points);
      entry.activity += 1;
      if (new Date(row.created_at).getTime() > new Date(entry.lastActivity).getTime()) entry.lastActivity = row.created_at;
      customers.set(key, entry);
    }
    return [...customers.values()].map((customer) => { const balance = Math.max(0, customer.balance); return { ...customer, email: customer.email || customer.phone || "Phone-only customer", balance, balanceKes: balance / 10 }; })
      .sort((a, b) => b.balance - a.balance || b.activity - a.activity).slice(0, 250);
  });
