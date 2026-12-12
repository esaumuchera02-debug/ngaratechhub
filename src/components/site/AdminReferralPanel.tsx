import { useQuery } from "@tanstack/react-query";
import { getAdminReferralSummary } from "@/lib/admin-referrals.functions";

type ReferralRow = { id: string; referrer_email: string | null; referrer_phone: string | null; referred_email: string | null; referred_phone: string | null; status: string; created_at: string };

export function AdminReferralPanel() {
  const query = useQuery({ queryKey: ["admin-customer-referrals"], queryFn: () => getAdminReferralSummary(), staleTime: 30_000 });
  const rows: ReferralRow[] = query.data ?? [];
  const attributed = rows.filter((row) => Boolean(row.referred_email || row.referred_phone));
  const rewarded = attributed.filter((row) => row.status === "rewarded").length;
  const pending = attributed.filter((row) => row.status === "pending").length;
  return <section className="rounded-xl border bg-card p-4 sm:p-5">
    <h3 className="font-bold">Customer referrals</h3>
    <p className="mt-1 text-xs text-muted-foreground">After a referred customer’s first paid order of KES 500 or more, the referrer earns 100 points and the new customer earns 50 points.</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      <div className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">Attributed referrals</p><p className="mt-1 text-xl font-black">{attributed.length}</p></div>
      <div className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">Awaiting purchase</p><p className="mt-1 text-xl font-black">{pending}</p></div>
      <div className="rounded-lg bg-muted/40 p-3"><p className="text-xs text-muted-foreground">Rewarded</p><p className="mt-1 text-xl font-black">{rewarded}</p></div>
    </div>
    {query.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading referrals…</p> : query.isError ? <p className="mt-4 text-sm text-destructive">Referral report unavailable.</p> : attributed.length > 0 ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[600px] text-left text-xs"><thead className="border-b text-muted-foreground"><tr><th className="py-2 pr-3">Referrer</th><th className="py-2 pr-3">Referred customer</th><th className="py-2 pr-3">Status</th><th className="py-2">Date</th></tr></thead><tbody className="divide-y">{attributed.map((row) => <tr key={row.id}><td className="py-2 pr-3">{row.referrer_phone || row.referrer_email || "—"}</td><td className="py-2 pr-3">{row.referred_phone || row.referred_email || "—"}</td><td className="py-2 pr-3 capitalize">{row.status}</td><td className="py-2">{new Date(row.created_at).toLocaleDateString("en-KE")}</td></tr>)}</tbody></table></div> : <p className="mt-4 text-sm text-muted-foreground">No attributed referrals yet.</p>}
  </section>;
}
