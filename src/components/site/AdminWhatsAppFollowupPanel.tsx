import { useQuery } from "@tanstack/react-query";
import { getAdminWhatsAppOptIns } from "@/lib/admin-whatsapp-consent.functions";

type OptInContact = { email: string; phone: string; consented_at: string };

export function AdminWhatsAppFollowupPanel() {
  const query = useQuery({ queryKey: ["admin-whatsapp-opt-ins"], queryFn: () => getAdminWhatsAppOptIns(), staleTime: 60_000 });
  const contacts: OptInContact[] = query.data ?? [];
  return <section className="rounded-xl border bg-card p-4 sm:p-5">
    <div><h3 className="font-bold">WhatsApp follow-ups</h3><p className="mt-1 text-xs text-muted-foreground">Only customers who explicitly opted in appear here. Open a prepared message in WhatsApp; messages are sent manually, not automatically.</p></div>
    <p className="mt-3 text-sm font-semibold">{contacts.length} opted-in contact(s)</p>
    {query.isLoading ? <p className="mt-3 text-sm text-muted-foreground">Loading opted-in contacts…</p> : query.isError ? <p className="mt-3 text-sm text-destructive">Could not load marketing contacts.</p> : contacts.length ? <ul className="mt-3 divide-y">{contacts.map((contact) => <li key={contact.email} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-semibold">{contact.email}</p><p className="text-xs text-muted-foreground">{contact.phone} · Opted in {new Date(contact.consented_at).toLocaleDateString("en-KE")}</p></div><a href={"https://wa.me/" + contact.phone + "?text=" + encodeURIComponent("Hello, this is Ngara Tech Hub. We are sharing a relevant shop update with customers who opted in to WhatsApp offers. You can turn off marketing messages in your customer account preferences.")} target="_blank" rel="noreferrer" className="rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-muted">Open WhatsApp</a></li>)}</ul> : <p className="mt-3 text-sm text-muted-foreground">No customers have opted in yet.</p>}
  </section>;
}
