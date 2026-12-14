import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { generatePrivacyDataExport, getAdminPrivacyRequests, updateAdminPrivacyRequest } from "@/lib/privacy-requests.functions";
import { privatePageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin_/privacy-requests")({
  head: () => privatePageHead("/admin/privacy-requests", "Privacy Requests — Ngara Tech Hub Admin", "Restricted data rights request management."),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: isAdmin, error } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    if (error || !isAdmin) throw redirect({ to: "/account" });
  },
  component: PrivacyRequestsAdmin,
});

function PrivacyRequestsAdmin() {
  const qc = useQueryClient();
  const fetchRequests = useServerFn(getAdminPrivacyRequests);
  const saveRequest = useServerFn(updateAdminPrivacyRequest);
  const generateExport = useServerFn(generatePrivacyDataExport);
  const authHeaders = async () => { const { data } = await supabase.auth.getSession(); const token = data.session?.access_token; if (!token) throw new Error("Please sign in again."); return { Authorization: `Bearer ${token}` }; };
  const requests = useQuery({ queryKey: ["admin-privacy-requests"], queryFn: async () => fetchRequests({ headers: await authHeaders() }), refetchInterval: 30_000 });
  const [drafts, setDrafts] = useState<Record<string, { status: "received" | "identity_verification_required" | "in_progress" | "completed" | "declined"; notes: string }>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [generating, setGenerating] = useState<string | null>(null);
  const rows = requests.data ?? [];
  return <main className="container-site min-h-screen py-10">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="eyebrow">Restricted admin workspace</p><h1 className="display mt-2 text-3xl">Privacy requests</h1><p className="mt-2 max-w-2xl text-sm text-muted-foreground">Only authorised admins can view these requests. Verify the requester before disclosing, correcting or deleting personal information. Record the action taken and any lawful retention reason.</p></div><Link to="/admin" className="rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-muted">Back to admin</Link></div>
    <div className="mt-7 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-muted px-3 py-1.5">{rows.filter((r) => !["completed","declined"].includes(r.status)).length} open</span><span className="rounded-full bg-muted px-3 py-1.5">{rows.filter((r) => r.status === "completed").length} completed</span></div>
    {requests.isLoading ? <p className="mt-8 text-sm text-muted-foreground">Loading privacy requests…</p> : requests.isError ? <div role="alert" className="mt-8 rounded-xl border p-5"><p className="font-semibold text-destructive">Privacy requests could not be loaded.</p><button type="button" onClick={() => void requests.refetch()} className="mt-2 text-sm font-semibold underline">Retry</button></div> : rows.length ? <div className="mt-6 space-y-4">{rows.map((request) => {
      const draft = drafts[request.id] ?? { status: request.status as "received" | "identity_verification_required" | "in_progress" | "completed" | "declined", notes: request.admin_notes ?? "" };
      return <article key={request.id} className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">{new Date(request.created_at).toLocaleString("en-KE")} · {request.email}</p><h2 className="mt-1 text-lg font-bold capitalize">{request.request_type.replaceAll("_", " ")}</h2></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold capitalize">{request.status.replaceAll("_", " ")}</span></div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{request.details}</p>
        <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
          <label className="grid gap-1 text-xs font-semibold">Status<select value={draft.status} onChange={(e) => setDrafts((current) => ({ ...current, [request.id]: { ...draft, status: e.target.value as typeof draft.status } }))} className="h-10 rounded-lg border bg-background px-2 text-sm font-normal"><option value="received">Received</option><option value="identity_verification_required">Verify identity</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="declined">Declined (record reason)</option></select></label>
          <label className="grid gap-1 text-xs font-semibold">Admin notes / action log<textarea value={draft.notes} onChange={(e) => setDrafts((current) => ({ ...current, [request.id]: { ...draft, notes: e.target.value } }))} rows={2} maxLength={2000} placeholder="Identity checked, systems searched, records corrected/deleted, lawful retention reason…" className="rounded-lg border bg-background px-3 py-2 text-sm font-normal" /></label>
          <button type="button" disabled={saving === request.id} onClick={async () => { setSaving(request.id); try { await saveRequest({ data: { requestId: request.id, status: draft.status, adminNotes: draft.notes }, headers: await authHeaders() }); await qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] }); toast.success("Privacy request updated."); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update request."); } finally { setSaving(null); } }} className="h-10 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{saving === request.id ? "Saving…" : "Save update"}</button>
        </div>
        {["access", "portability"].includes(request.request_type) && <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-dashed p-3">
          <div><p className="text-sm font-semibold">Customer data package</p><p className="text-xs text-muted-foreground">{request.export_generated_at ? "Generated " + new Date(request.export_generated_at).toLocaleString("en-KE") : "No export has been generated yet."} {draft.status !== "in_progress" && draft.status !== "completed" ? "Verify identity and move the request to In progress first." : "The customer can download the JSON report from their account after this request is completed."}</p></div>
          <button type="button" disabled={generating === request.id || !["in_progress", "completed"].includes(draft.status)} onClick={async () => { setGenerating(request.id); try { await generateExport({ data: { requestId: request.id }, headers: await authHeaders() }); await qc.invalidateQueries({ queryKey: ["admin-privacy-requests"] }); toast.success("Customer data package generated and stored securely."); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not generate the data package."); } finally { setGenerating(null); } }} className="h-10 rounded-lg border px-4 text-sm font-bold hover:bg-muted disabled:opacity-50">{generating === request.id ? "Generating…" : request.export_generated_at ? "Regenerate data package" : "Generate data package"}</button>
        </div>}
      </article>;
    })}</div> : <div className="mt-8 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No privacy requests have been submitted.</div>}
  </main>;
}
