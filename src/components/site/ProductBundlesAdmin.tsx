import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatKES } from "@/lib/business";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Product } from "@/lib/products";
import { toast } from "sonner";

type Bundle = { id: string; title: string; description: string | null; product_ids: string[]; bundle_price: number; active: boolean; starts_at: string | null; ends_at: string | null };

export function ProductBundlesAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Bundle | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [productIds, setProductIds] = useState<string[]>([]);
  const [active, setActive] = useState(false);\n  const [startsAt, setStartsAt] = useState("");\n  const [endsAt, setEndsAt] = useState("");
  const bundles = useQuery({ queryKey: ["admin-product-bundles"], queryFn: async () => {
    const { data, error } = await supabase.from("product_bundles").select("*").order("created_at", { ascending: false });
    if (error) throw error; return (data ?? []) as Bundle[];
  }});
  const products = useQuery({ queryKey: ["admin-bundle-products"], queryFn: async () => {
    const { data, error } = await supabase.from("products").select("id,name,price,in_stock,active").eq("active", true).order("name");
    if (error) throw error; return (data ?? []) as Product[];
  }});
  function reset() { setEditing(null); setTitle(""); setDescription(""); setPrice(""); setProductIds([]); setActive(false); setStartsAt(""); setEndsAt(""); }
  function startEdit(bundle: Bundle) { setEditing(bundle); setTitle(bundle.title); setDescription(bundle.description ?? ""); setPrice(String(bundle.bundle_price)); setProductIds(bundle.product_ids); setActive(bundle.active); setStartsAt(bundle.starts_at ? new Date(bundle.starts_at).toISOString().slice(0, 16) : ""); setEndsAt(bundle.ends_at ? new Date(bundle.ends_at).toISOString().slice(0, 16) : ""); }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const numericPrice = Number(price);
    if (productIds.length < 2 || productIds.length > 8) { toast.error("Choose between 2 and 8 products."); return; }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) { toast.error("Enter a valid bundle price."); return; }
    const selected = (products.data ?? []).filter((p) => productIds.includes(p.id));
    if (selected.length !== productIds.length || selected.some((p) => !p.in_stock || p.price == null)) { toast.error("All bundle products must be active, in stock and have a price."); return; }
    const regularTotal = selected.reduce((sum, p) => sum + Number(p.price), 0);
    if (numericPrice >= regularTotal) { toast.error("Bundle price must be lower than the combined regular price."); return; }
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) { toast.error("The offer end must be after its start."); return; }\n    const payload = { title: title.trim(), description: description.trim() || null, product_ids: productIds, bundle_price: numericPrice, active, starts_at: startsAt ? new Date(startsAt).toISOString() : null, ends_at: endsAt ? new Date(endsAt).toISOString() : null };
    const result = editing
      ? await supabase.from("product_bundles").update(payload).eq("id", editing.id)
      : await supabase.from("product_bundles").insert(payload);
    if (result.error) { toast.error(result.error.message); return; }
    toast.success(editing ? "Bundle updated." : "Bundle created.");
    reset(); await qc.invalidateQueries({ queryKey: ["admin-product-bundles"] }); await qc.invalidateQueries({ queryKey: ["shop-product-bundles"] });
  }
  async function remove(id: string) {
    if (!confirm("Delete this bundle?")) return;
    const { error } = await supabase.from("product_bundles").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Bundle deleted."); await qc.invalidateQueries({ queryKey: ["admin-product-bundles"] });
  }
  return <section className="mt-8 space-y-6">
    <div><h2 className="text-xl font-bold">Product bundles</h2><p className="mt-1 text-sm text-muted-foreground">Create discounted combinations, schedule weekly offers and publish them for customers. Bundle prices shown here are currently WhatsApp enquiry offers; M-PESA checkout still uses regular item prices.</p></div>
    <form onSubmit={save} className="grid max-w-3xl gap-4 rounded-xl border bg-white p-5">
      <div className="grid gap-1.5"><Label>Bundle title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={100} placeholder="e.g. Complete Phone Protection Kit" /></div>
      <div className="grid gap-1.5"><Label>Description</Label><Textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} placeholder="Tell customers why these products work well together." /></div>
      <div className="grid gap-2"><Label>Choose products (2–8)</Label><div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-3">{(products.data ?? []).map((product) => <label key={product.id} className="flex items-center justify-between gap-3 text-sm"><span className="flex min-w-0 items-center gap-2"><input type="checkbox" checked={productIds.includes(product.id)} onChange={(e) => setProductIds((old) => e.target.checked ? [...old, product.id] : old.filter((id) => id !== product.id))} /><span className="truncate">{product.name}</span></span><span className="shrink-0 text-muted-foreground">{formatKES(product.price)}</span></label>)}</div><p className="text-xs text-muted-foreground">{productIds.length} selected. Only active products with a price and stock can be saved.</p></div>
      <div className="grid gap-1.5"><Label>Bundle price (KES)</Label><Input type="number" min="1" step="1" value={price} onChange={(e) => setPrice(e.target.value)} required /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Publish this bundle on the shop page</label>\n      <div className="grid gap-3 sm:grid-cols-2"><div className="grid gap-1.5"><Label htmlFor="bundle-starts">Offer starts (optional)</Label><Input id="bundle-starts" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} /></div><div className="grid gap-1.5"><Label htmlFor="bundle-ends">Offer ends (optional)</Label><Input id="bundle-ends" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} /></div></div>\n      <p className="text-xs text-muted-foreground">Set an end date to label this as a limited-time offer. It automatically stops appearing after the end time.</p>
      <div className="flex flex-wrap gap-2"><Button type="submit" disabled={bundles.isLoading || products.isLoading}>{editing ? "Save changes" : "Create bundle"}</Button>{editing && <Button type="button" variant="outline" onClick={reset}>Cancel edit</Button>}</div>
    </form>
    <div className="grid gap-3">{(bundles.data ?? []).map((bundle) => <article key={bundle.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4"><div className="min-w-0"><p className="font-semibold">{bundle.title} <span className="ml-2 text-xs font-medium text-muted-foreground">{bundle.active ? "Published" : "Draft"}</span></p><p className="mt-1 text-sm text-muted-foreground">{bundle.product_ids.length} products · {formatKES(bundle.bundle_price)}</p></div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => startEdit(bundle)}>Edit</Button><Button size="sm" variant="destructive" onClick={() => void remove(bundle.id)}>Delete</Button></div></article>)}</div>
  </section>;
}
