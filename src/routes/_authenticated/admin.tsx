import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { draftEnquiryReply } from "@/lib/enquiry-reply.functions";
import { containsPrice, isPrintingEnquiry } from "@/lib/enquiry-reply";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES, formatKES } from "@/lib/business";
import type { Product } from "@/lib/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { privatePageHead } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => privatePageHead("/admin", "Admin — Ngara Tech Hub", "Private administration for Ngara Tech Hub products and enquiries."),
  component: Admin,
});

function Admin() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"products" | "enquiries">("products");
  const [editing, setEditing] = useState<Partial<Product> | null>(null);

  const role = useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      const { data } = await supabase.rpc("has_role", { _user_id: u.user!.id, _role: "admin" });
      return !!data;
    },
  });
  const products = useQuery({
    queryKey: ["admin-products"],
    enabled: role.data === true,
    queryFn: async () => (await supabase.from("products").select("*").order("created_at", { ascending: false })).data as Product[],
  });
  const enquiries = useQuery({
    queryKey: ["admin-enquiries"],
    enabled: role.data === true,
    queryFn: async () => (await supabase.from("enquiries").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    let image_url = editing?.image_url ?? null;
    const file = fd.get("image") as File | null;
    if (file && file.size > 0) {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "")}`;
      const up = await supabase.storage.from("product-images").upload(path, file);
      if (up.error) { toast.error(up.error.message); return; }
      const signed = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
      image_url = signed.data?.signedUrl ?? null;
    }
    const priceRaw = String(fd.get("price") ?? "").trim();
    const row = {
      name: String(fd.get("name")).trim(),
      description: String(fd.get("description") ?? "").trim() || null,
      category: String(fd.get("category")),
      price: priceRaw ? Number(priceRaw) : null,
      in_stock: fd.get("in_stock") === "on",
      active: fd.get("active") === "on",
      image_url,
    };
    if (!row.name) { toast.error("Name is required"); return; }
    const res = editing?.id
      ? await supabase.from("products").update(row).eq("id", editing.id)
      : await supabase.from("products").insert(row);
    if (res.error) { toast.error(res.error.message); return; }
    toast.success("Saved");
    setEditing(null);
    qc.invalidateQueries();
  }

  async function del(id: string) {
    if (!confirm("Delete this product?")) return;
    await supabase.from("products").delete().eq("id", id);
    qc.invalidateQueries();
  }

  async function setStatus(id: string, status: string) {
    await supabase.from("enquiries").update({ status }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-enquiries"] });
  }

  if (role.isLoading) return <p className="container-site py-20">Loading…</p>;
  if (!role.data)
    return (
      <section className="container-site py-20">
        <h1 className="text-2xl font-bold">No admin access</h1>
        <p className="mt-2 text-muted-foreground">This account isn't an administrator.</p>
        <Button className="mt-6" variant="outline" onClick={signOut}>Sign out</Button>
      </section>
    );

  return (
    <section className="container-site py-12">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Dashboard</h1>
        <Button variant="outline" onClick={signOut}>Sign out</Button>
      </div>
      <div className="mt-8 flex gap-2 border-b">
        {(["products", "enquiries"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold capitalize ${tab === t ? "border-primary" : "border-transparent text-muted-foreground"}`}>{t}</button>
        ))}
      </div>

      {tab === "products" ? (
        <div className="mt-8">
          {editing ? (
            <form onSubmit={save} className="grid max-w-xl gap-4 rounded-lg border p-6">
              <div className="grid gap-1.5"><Label>Name</Label><Input name="name" defaultValue={editing.name ?? ""} required maxLength={150} /></div>
              <div className="grid gap-1.5"><Label>Description</Label><Textarea name="description" defaultValue={editing.description ?? ""} maxLength={1000} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5"><Label>Category</Label>
                  <select name="category" defaultValue={editing.category ?? "Other"} className="h-10 rounded-md border bg-background px-3 text-sm">
                    {PRODUCT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="grid gap-1.5"><Label>Price (KES)</Label><Input name="price" type="number" min="0" step="1" defaultValue={editing.price ?? ""} placeholder="Leave empty for 'on request'" /></div>
              </div>
              <div className="grid gap-1.5"><Label>Image</Label><Input name="image" type="file" accept="image/*" /></div>
              <div className="flex gap-6 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" name="in_stock" defaultChecked={editing.in_stock ?? true} /> In stock</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={editing.active ?? true} /> Visible in shop</label>
              </div>
              <div className="flex gap-2"><Button type="submit">Save</Button><Button type="button" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
            </form>
          ) : (
            <Button onClick={() => setEditing({})}>Add product</Button>
          )}
          <ul className="mt-8 divide-y rounded-lg border">
            {(products.data ?? []).map((p) => (
              <li key={p.id} className="flex items-center gap-4 p-4">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-surface">{p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.category} · {formatKES(p.price)}{!p.active && " · hidden"}{!p.in_stock && " · out of stock"}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditing(p)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => del(p.id)}>Delete</Button>
              </li>
            ))}
            {products.data?.length === 0 && <li className="p-6 text-sm text-muted-foreground">No products yet.</li>}
          </ul>
        </div>
      ) : (
        <ul className="mt-8 divide-y rounded-lg border">
          {(enquiries.data ?? []).map((q) => (
            <li key={q.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{q.name} <span className="text-xs font-normal text-muted-foreground">· {q.kind}{q.service ? ` · ${q.service}` : ""}</span></p>
                <select value={q.status} onChange={(e) => setStatus(q.id, e.target.value)} className="h-8 rounded-md border bg-background px-2 text-xs">
                  {["new", "contacted", "done"].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{q.phone}{q.email ? ` · ${q.email}` : ""} · {new Date(q.created_at).toLocaleString()}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{q.message}</p>
              {isPrintingEnquiry(q.service) && (
                <ReplyDraft enquiry={q} onSent={() => q.status === "new" && setStatus(q.id, "contacted")} />
              )}
            </li>
          ))}
          {enquiries.data?.length === 0 && <li className="p-6 text-sm text-muted-foreground">No enquiries yet.</li>}
        </ul>
      )}
    </section>
  );
}

function ReplyDraft({ enquiry, onSent }: { enquiry: { id: string; name: string; phone: string; email: string | null; service: string | null }; onSent: () => void }) {
  const draftFn = useServerFn(draftEnquiryReply);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [approved, setApproved] = useState(false);
  const hasPrice = containsPrice(draft);

  async function generate() {
    setLoading(true); setApproved(false);
    try {
      const res = await draftFn({ data: { id: enquiry.id } });
      if (res.draft) setDraft(res.draft);
      if (res.error) toast.error(res.error);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't create a draft");
    } finally { setLoading(false); }
  }

  const phone = enquiry.phone.replace(/\D/g, "").replace(/^0/, "254");
  return (
    <div className="mt-4 rounded-md border bg-surface p-4">
      {!draft ? (
        <Button size="sm" variant="outline" onClick={generate} disabled={loading}>{loading ? "Drafting…" : "Draft reply"}</Button>
      ) : (
        <div className="grid gap-3">
          <Label className="text-xs">Draft reply — review and edit before sending</Label>
          <Textarea value={draft} onChange={(e) => { setDraft(e.target.value); setApproved(false); }} rows={6} />
          {hasPrice && <p className="text-xs text-destructive">This draft mentions a price. Remove it, or make sure it's your real price.</p>}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} /> I've checked this reply and approve sending it</label>
          <div className="flex flex-wrap gap-2">
            {approved ? (
              <Button size="sm" asChild><a href={`https://wa.me/${phone}?text=${encodeURIComponent(draft)}`} target="_blank" rel="noreferrer" onClick={onSent}>Send on WhatsApp</a></Button>
            ) : (
              <Button size="sm" disabled>Send on WhatsApp</Button>
            )}
            {enquiry.email && (approved ? (
              <Button size="sm" variant="outline" asChild><a href={`mailto:${enquiry.email}?subject=${encodeURIComponent(`Re: ${enquiry.service ?? "your enquiry"}`)}&body=${encodeURIComponent(draft)}`} onClick={onSent}>Send by email</a></Button>
            ) : (
              <Button size="sm" variant="outline" disabled>Send by email</Button>
            ))}
            <Button size="sm" variant="ghost" onClick={generate} disabled={loading}>{loading ? "Drafting…" : "Redraft"}</Button>
          </div>
        </div>
      )}
    </div>
  );
}
