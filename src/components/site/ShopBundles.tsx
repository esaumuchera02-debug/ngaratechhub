import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getActiveProductBundles } from "@/lib/shop-growth.functions";
import { productsQuery, productSlug, type Product } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";

type Bundle = { id: string; title: string; description: string | null; product_ids: string[]; bundle_price: number; starts_at: string | null; ends_at: string | null };

export function ShopBundles() {
  const { data: bundles = [] } = useQuery({
    queryKey: ["shop-product-bundles"],
    queryFn: () => getActiveProductBundles() as Promise<Bundle[]>,
    staleTime: 60_000,
  });
  const { data: catalogue = [] } = useQuery(productsQuery);
  const available = new Map(catalogue.filter((product) => product.active && product.in_stock).map((product) => [product.id, product]));
  const data = bundles
    .map((bundle) => ({
      ...bundle,
      products: bundle.product_ids.map((id) => available.get(id)).filter((product): product is Product => Boolean(product)),
    }))
    .filter((bundle) => bundle.products.length === bundle.product_ids.length && bundle.products.length >= 2)
    .slice(0, 8);

  if (!data.length) return null;
  return <section className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-5 md:p-7">
    <p className="eyebrow">SAVE MORE TOGETHER</p>
    <h2 className="display mt-2 text-2xl md:text-3xl">Curated accessory bundles</h2>
    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Useful combinations selected by Ngara Tech Hub. Explore each item and contact us to order the discounted bundle price.</p>
    <div className="mt-5 grid gap-4 md:grid-cols-2">{data.map((bundle) => {
      const regularTotal = bundle.products.reduce((sum, product) => sum + Number(product.price ?? 0), 0);
      const saving = Math.max(0, regularTotal - Number(bundle.bundle_price));
      return <article key={bundle.id} className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            {bundle.ends_at && <span className="mb-1 inline-flex rounded-full bg-primary/10 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary">Limited-time offer</span>}
            <h3 className="font-bold">{bundle.title}</h3>
            {bundle.description && <p className="mt-1 text-sm text-muted-foreground">{bundle.description}</p>}
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">Save {formatKES(saving)}</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">{bundle.products.map((product) => (
          <Link key={product.id} to="/shop/$productId" params={{ productId: productSlug(product) }} className="min-w-0">
            <div className="aspect-square overflow-hidden rounded-lg bg-secondary">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-contain" loading="lazy" /> : null}</div>
            <p className="mt-2 line-clamp-2 text-sm font-semibold">{product.name}</p>
            <p className="text-xs text-muted-foreground">{formatKES(product.price)}</p>
          </Link>
        ))}</div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t pt-3">
          <div><p className="text-xs text-muted-foreground">Bundle offer price</p><p className="text-xl font-black">{formatKES(bundle.bundle_price)}</p></div>
          <a href={waLink(`Hi Ngara Tech Hub, I’m interested in the ${bundle.title} bundle. Please confirm availability and how I can order it.`)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:brightness-110">Order bundle</a>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">Discounted bundle price is confirmed by our team before payment. Online cart checkout remains at listed product prices.</p>
      </article>;
    })}</div>
  </section>;
}
