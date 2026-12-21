import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { confirmWhatsAppPhoneVerification, getAdminPendingPhoneVerifications } from "@/lib/phone-verification.functions";

type PendingRequest = Awaited<ReturnType<typeof getAdminPendingPhoneVerifications>>[number];

export function AdminPhoneVerificationsPanel() {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [senderPhones, setSenderPhones] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const requests = useQuery({
    queryKey: ["admin-pending-phone-verifications"],
    queryFn: () => getAdminPendingPhoneVerifications({ data: {} }),
    refetchInterval: 15_000,
    staleTime: 5_000,
  });

  const confirm = async (request: PendingRequest) => {
    setSavingId(request.id);
    try {
      await confirmWhatsAppPhoneVerification({
        data: {
          requestId: request.id,
          code: codes[request.id] ?? "",
          senderPhone: senderPhones[request.id] ?? "",
        },
      });
      toast.success(`Mobile number +${request.phone} verified successfully.`);
      setCodes((current) => ({ ...current, [request.id]: "" }));
      setSenderPhones((current) => ({ ...current, [request.id]: "" }));
      await requests.refetch();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not confirm this mobile number.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold">Pending phone verifications</h3>
          <p className="mt-1 text-xs text-muted-foreground">Match the six-digit code and confirm that the WhatsApp sender is messaging from the exact number shown on the request. Codes expire after 15 minutes.</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => void requests.refetch()} disabled={requests.isFetching}>{requests.isFetching ? "Refreshing…" : "Refresh"}</Button>
      </div>
      {requests.isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading pending requests…</p>
        : requests.isError ? <p className="mt-4 text-sm text-destructive">Pending phone verifications could not be loaded. Refresh to try again.</p>
        : requests.data?.length ? (
          <div className="mt-4 space-y-3">
            {requests.data.map((request: PendingRequest) => (
              <article key={request.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">+{request.phone}</p>
                  <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-800">Pending</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Requested {new Date(request.created_at).toLocaleString("en-KE")} · Expires {new Date(request.expires_at).toLocaleTimeString("en-KE")}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <label className="grid gap-1 text-xs font-medium">6-digit code received on WhatsApp
                    <Input value={codes[request.id] ?? ""} onChange={(event) => setCodes((current) => ({ ...current, [request.id]: event.target.value.replace(/\D/g, "").slice(0, 6) }))} inputMode="numeric" maxLength={6} placeholder="Enter customer's code" />
                  </label>
                  <label className="grid gap-1 text-xs font-medium">WhatsApp sender's number (verify in chat)
                    <Input value={senderPhones[request.id] ?? ""} onChange={(event) => setSenderPhones((current) => ({ ...current, [request.id]: event.target.value }))} placeholder="0712 345 678" />
                  </label>
                </div>
                <Button className="mt-3 w-full sm:w-auto" size="sm" disabled={savingId === request.id || (codes[request.id] ?? "").length !== 6 || (senderPhones[request.id] ?? "").trim().length < 9} onClick={() => void confirm(request)}>{savingId === request.id ? "Confirming…" : "Confirm Verified"}</Button>
              </article>
            ))}
          </div>
        ) : <p className="mt-4 rounded-lg bg-muted/40 p-4 text-sm text-muted-foreground">No pending phone verification requests.</p>}
    </section>
  );
}
