import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { executePrivacyRequestAnonymisation, generatePrivacyDataExport, getAdminPrivacyRequests, previewPrivacyDeletion, updateAdminPrivacyRequest } from "@/lib/privacy-requests.functions";

type RequestStatus = "received" | "identity_verification_required" | "in_progress" | "completed" | "declined";

export function AdminPrivacyRequestsPanel() {
  const qc = useQueryClient();
  const fetchRequests = useServerFn(getAdminPrivacyRequests);
  const saveRequest = useServerFn(updateAdminPrivacyRequest);
  const generateExport = useServerFn(generatePrivacyDataExport);
  const previewDeletion = useServerFn(previewPrivacyDeletion);
  const executeAnonymisation = useServerFn(executePrivacyRequestAnonymisation);
  const authHeaders = async () => {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error("Please sign in again.");
    return { Authorization: `Bearer ${token}` };
  };
  const requests = useQuery({
    queryKey: ["admin-privacy-requests"],
    queryFn: async () => fetchRequests({ headers: await authHeaders() }),
    refetchInterval: 30_000,
  });
  const [drafts, setDrafts] = useState<Record<string, { status: RequestStatus; notes: string }>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState<string | null>(null);
  const [deletionPreviews, setDeletionPreviews] = useState<Record<string, { generatedAt: string; counts: Record<string, number>; exclusions: string[] }>>({});
  const [confirmations, setConfirmations] = useState<Record<string, string>>({});
  const [anonymising, setAnonymising] = useState<string | null>(null);
  const [anonymisationResults, setAnonymisationResults] = useState<Record<string, Record<string, unknown>>>({});
  const rows = requests.data ?? [];
  const openCount = rows.filter((r) => !["completed", "declined"].includes(r.status)).length;
  const completedCount = rows.filter((r) => r.status === "completed").length;
  const exportCount = rows.filter((r) => Boolean(r.export_generated_at)).length;

  return <section className="mt-8 space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Customer rights & compliance</p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Privacy request centre</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Review customer access, correction, deletion and portability requests. Verify identity, record every action and securely generate data packages.</p>
      </div>
      <button type="button" onClick={() => void requests.refetch()} disabled={requests.isFetching} className="h-10 rounded-lg border bg-card px-4 text-sm font-semibold hover:bg-muted disabled:opacity-50">{requests.isFetching ? "Refreshing…" : "Refresh requests"}</button>
    </div>

    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs font-medium text-muted-foreground">Total requests</p><p className="mt-1 text-2xl font-black tabular-nums">{rows.length}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs font-medium text-muted-foreground">Awaiting action</p><p className="mt-1 text-2xl font-black tabular-nums">{openCount}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs font-medium text-muted-foreground">Completed</p><p className="mt-1 text-2xl font-black tabular-nums">{completedCount}</p></div>
      <div className="rounded-2xl border bg-card p-4"><p className="text-xs font-medium text-muted-foreground">Packages generated</p><p className="mt-1 text-2xl font-black tabular-nums">{exportCount}</p></div>
    </div>

    {requests.isLoading ? <div className="rounded-2xl border bg-card p-10 text-center text-sm text-muted-foreground">Loading customer requests…</div>
      : requests.isError ? <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6"><p className="font-semibold text-destructive">Privacy requests could not be loaded.</p><p className="mt-1 text-sm text-muted-foreground">Check the database migration and admin permissions, then retry.</p><button type="button" onClick={() => void requests.refetch()} className="mt-3 text-sm font-bold underline">Try again</button></div>
      : rows.length === 0 ? <div className="rounded-2xl border border-dashed p-10 text-center"><p className="font-semibold">No privacy requests yet</p><p className="mt-1 text-sm text-muted-foreground">New customer data-rights requests will appear here.</p></div>
      : <div className="space-y-4">{rows.map((request) => {
        const draft = drafts[request.id] ?? { status: request.status as RequestStatus, notes: request.admin_notes ?? "" };
        const deletionPreview = deletionPreviews[request.id];
        const accessRequest = ["access", "portability"].includes(request.request_type);
        const statusClass = request.status === "completed" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : request.status === "declined" ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-amber-500/30 bg-amber-500/10 text-amber-700";
        return <article key={request.id} className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b bg-muted/20 p-4 sm:p-5">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">{new Date(request.created_at).toLocaleString("en-KE")} · Ref {request.id.slice(0, 8).toUpperCase()}</p>
              <h3 className="mt-1 text-lg font-bold capitalize">{request.request_type.replaceAll("_", " ")}</h3>
              <p className="mt-1 break-all text-sm text-muted-foreground">{request.email}</p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-xs font-bold capitalize ${statusClass}`}>{request.status.replaceAll("_", " ")}</span>
          </div>
          <div className="grid gap-5 p-4 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Customer's request</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{request.details}</p>
              {request.admin_notes && <div className="mt-4 rounded-xl bg-muted/40 p-3"><p className="text-xs font-bold text-muted-foreground">Previous admin notes</p><p className="mt-1 whitespace-pre-wrap text-sm">{request.admin_notes}</p></div>}
              {request.request_type === "deletion" && <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                <p className="text-sm font-bold">Deletion impact preview</p>
                <p className="mt-1 text-xs text-muted-foreground">After identity verification and moving this request to In progress, preview matching records. This does not delete or change anything.</p>
                <button type="button" disabled={previewing === request.id || draft.status !== "in_progress"} onClick={async () => {
                  setPreviewing(request.id);
                  try {
                    const result = await previewDeletion({ data: { requestId: request.id }, headers: await authHeaders() });
                    setDeletionPreviews((current) => ({ ...current, [request.id]: result }));
                    toast.success("Deletion preview generated. No customer data was changed.");
                  } catch (error) { toast.error(error instanceof Error ? error.message : "Could not preview deletion records."); }
                  finally { setPreviewing(null); }
                }} className="mt-3 h-10 rounded-lg border bg-background px-4 text-sm font-bold hover:bg-muted disabled:opacity-50">{previewing === request.id ? "Checking records…" : "Preview affected records"}</button>
                {deletionPreview && !anonymisationResults[request.id] && <div className="mt-4 space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-sm font-bold">Final anonymisation confirmation</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">This removes marketing sign-up, abandoned-cart and customer-preference records; anonymises review identity/text, loyalty-ledger identifiers and referral attribution. It does not delete orders, M-PESA receipts, accounting evidence, print enquiries, artwork files or the customer login account.</p>
                  <label className="grid gap-1.5 text-xs font-semibold">Type ANONYMISE CUSTOMER DATA to confirm
                    <input value={confirmations[request.id] ?? ""} onChange={(event) => setConfirmations((current) => ({ ...current, [request.id]: event.target.value }))} autoComplete="off" className="h-10 rounded-lg border bg-background px-3 text-sm font-normal" placeholder="ANONYMISE CUSTOMER DATA" />
                  </label>
                  <button type="button" disabled={anonymising === request.id || confirmations[request.id] !== "ANONYMISE CUSTOMER DATA" || draft.status !== "in_progress"} onClick={async () => {
                    if (!window.confirm("This will irreversibly anonymise the eligible customer records listed above. Financial order/payment records and print records will remain. Continue?")) return;
                    setAnonymising(request.id);
                    try {
                      const result = await executeAnonymisation({ data: { requestId: request.id, confirmation: "ANONYMISE CUSTOMER DATA" }, headers: await authHeaders() });
                      setAnonymisationResults((current) => ({ ...current, [request.id]: result.counts as Record<string, unknown> }));
                      await qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] });
                      toast.success("Anonymisation completed and audit record saved.");
                    } catch (error) { toast.error(error instanceof Error ? error.message : "Anonymisation could not be completed."); }
                    finally { setAnonymising(null); }
                  }} className="h-10 w-full rounded-lg bg-destructive px-4 text-sm font-bold text-destructive-foreground disabled:opacity-50">{anonymising === request.id ? "Anonymising…" : "Confirm and anonymise eligible data"}</button>
                </div>}
                {anonymisationResults[request.id] && <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                  <p className="text-sm font-bold">Anonymisation action completed</p>
                  <p className="mt-1 text-xs text-muted-foreground">The server recorded an audit entry. Financial and print records were retained.</p>
                  <pre className="mt-2 overflow-x-auto rounded-lg bg-background p-2 text-[11px]">{JSON.stringify(anonymisationResults[request.id], null, 2)}</pre>
                </div>}
                {deletionPreviews[request.id] && <div className="mt-3 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">Previewed {new Date(deletionPreview.generatedAt).toLocaleString("en-KE")} · verified account email: {request.email}</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {Object.entries(deletionPreview.counts).map(([label, count]) => <div key={label} className="rounded-lg border bg-background p-2"><p className="text-[11px] capitalize text-muted-foreground">{label}</p><p className="text-lg font-black tabular-nums">{count}</p></div>)}
                  </div>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">{deletionPreview.exclusions.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>}
              </div>}
              {accessRequest && <div className="mt-4 rounded-xl border border-dashed p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-sm font-bold">Secure data package</p><p className="mt-1 text-xs text-muted-foreground">{request.export_generated_at ? `Generated ${new Date(request.export_generated_at).toLocaleString("en-KE")}` : "Not generated yet"}</p></div><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${request.export_generated_at ? "bg-emerald-500/10 text-emerald-700" : "bg-muted text-muted-foreground"}`}>{request.export_generated_at ? "Package ready" : "Awaiting generation"}</span></div>
                <p className="mt-2 text-xs text-muted-foreground">The customer can download the package from their account after the request is completed.</p>
                <button type="button" disabled={generating === request.id || !["in_progress", "completed"].includes(draft.status)} onClick={async () => { setGenerating(request.id); try { await generateExport({ data: { requestId: request.id }, headers: await authHeaders() }); await qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] }); toast.success("Customer data package generated and stored securely."); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not generate the data package."); } finally { setGenerating(null); } }} className="mt-3 h-10 rounded-lg border px-4 text-sm font-bold hover:bg-muted disabled:opacity-50">{generating === request.id ? "Generating package…" : request.export_generated_at ? "Regenerate package" : "Generate data package"}</button>
              </div>}
            </div>
            <div className="space-y-3 rounded-xl bg-muted/20 p-3 sm:p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Processing & audit trail</p>
              <label className="grid gap-1.5 text-xs font-semibold">Request status<select value={draft.status} onChange={(e) => setDrafts((current) => ({ ...current, [request.id]: { ...draft, status: e.target.value as RequestStatus } }))} className="h-10 rounded-lg border bg-background px-3 text-sm font-normal"><option value="received">Received</option><option value="identity_verification_required">Identity verification required</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="declined">Declined</option></select></label>
              <label className="grid gap-1.5 text-xs font-semibold">Admin notes / action log<textarea value={draft.notes} onChange={(e) => setDrafts((current) => ({ ...current, [request.id]: { ...draft, notes: e.target.value } }))} rows={4} maxLength={2000} placeholder="Record identity checks, systems searched, actions taken or lawful retention reasons…" className="rounded-lg border bg-background px-3 py-2 text-sm font-normal" /></label>
              <button type="button" disabled={saving === request.id} onClick={async () => { setSaving(request.id); try { await saveRequest({ data: { requestId: request.id, status: draft.status, adminNotes: draft.notes }, headers: await authHeaders() }); await qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] }); toast.success("Privacy request updated."); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update request."); } finally { setSaving(null); } }} className="h-10 w-full rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{saving === request.id ? "Saving changes…" : "Save changes"}</button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">Access and portability requests require a generated package before they can be marked completed.</p>
            </div>
          </div>
        </article>;
      })}</div>}
  </section>;
}
