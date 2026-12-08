import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { formatKES, waLink } from "@/lib/business";
import { productSlug, type Product } from "@/lib/products";

type Bundle = { id: string; title: string; description: string | null; product_ids: string[]; bundle_price: number; starts_at: string | null; ends_at: string | null };
export function ShopBundles() {
  const { data = [] } = useQuery({ queryKey: ["shop-product-bundles"], queryFn: async () => {
    const now = new Date().toISOString();
    const { data, error } = await supabase.from("product_bundles").select("id,title,description,product_ids,bundle_price,starts_at,ends_at").eq("active", true).or(`starts_at.is.null,starts_at.lte.${now}`).or(`ends_at.is.null,ends_at.gt.${now}`).order("created_at", { ascending: false }).limit(8);
    if (error) throw error;
    const bundles = (data ?? []) as Bundle[];
    const ids = [...new Set(bundles.flatMap((b) => b.product_ids))];
    if (!ids.length) return [];
    const { data: products, error: productError } = await supabase.from("products").select("id,name,price,image_url,active,in_stock").in("id", ids).eq("active", true).eq("in_stock", true);
    if (productError) throw productError;
    const map = new Map((products ?? []).map((p) => [p.id, p as Product]));
    return bundles.map((bundle) => ({ ...bundle, products: bundle.product_ids.map((id) => map.get(id)).filter((p): p is Product => !!p) })).filter((b) => b.products.length === b.product_ids.length && b.products.length >= 2);
  }, staleTime: 60_000 });
  if (!data.length) return null;
  return <section className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-5 md:p-7">
    <p className="eyebrow">SAVE MORE TOGETHER</p><h2 className="display mt-2 text-2xl md:text-3xl">Curated accessory bundles</h2>
    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Useful combinations selected by Ngara Tech Hub. Explore the products in each bundle and ask us about the bundle offer.</p>
    <div className="mt-5 grid gap-4 md:grid-cols-2">{data.map((bundle) => {
      const regularTotal = bundle.products.reduce((sum, p) => sum + Number(p.price ?? 0), 0);
      const saving = Math.max(0, regularTotal - Number(bundle.bundle_price));
      return <article key={bundle.id} className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><div>{bundle.ends_at && <span className="mb-1 inline-flex rounded-full bg-primary/10 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary">Limited-time offer</span>}<h3 className="font-bold">{bundle.title}</h3>{bundle.description && <p className="mt-1 text-sm text-muted-foreground">{bundle.description}</p>}</div><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">Save {formatKES(saving)}</span></div>
        <div className="mt-4 grid grid-cols-2 gap-3">{bundle.products.map((p) => <Link key={p.id} to="/shop/$productId" params={{ productId: productSlug(p) }} className="min-w-0"><div className="aspect-square overflow-hidden rounded-lg bg-secondary">{p.image_url ? <img src={p.image_url} alt={p.name} className="h-full w-full object-contain" loading="lazy" /> : null}</div><p className="mt-2 line-clamp-2 text-sm font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{formatKES(p.price)}</p></Link>)}</div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3"><div><p className="text-xs text-muted-foreground">Bundle offer price</p><p className="text-xl font-black">{formatKES(bundle.bundle_price)}</p></div><a href={waLink(`Hi Ngara Tech Hub, I’m interested in the ${bundle.title} bundle. Please confirm availability and how I can order it.`)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110">Ask on WhatsApp</a></div>
      </article>;
    })}</div>
  </section>;
}
