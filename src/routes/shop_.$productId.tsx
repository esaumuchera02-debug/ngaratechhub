import { createFileRoute, Link, notFound, redirect, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ImageOff, ShoppingBag } from "lucide-react";
import { productQuery, productsQuery, productSlug } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead, SITE_URL } from "@/lib/seo";
import { Button } from "@/components/ui/button";
import { connectorLabels, relatedProducts } from "@/lib/product-discovery";
import { toast } from "sonner";

const UUID = /^[0-9a-f-]{36}$/i;

export const Route = createFileRoute("/shop_/$productId")({
  loader: async ({ context, params }) => {
    const catalogue = await context.queryClient.ensureQueryData(productsQuery);
    const product = UUID.test(params.productId)
      ? catalogue.find((item) => item.id === params.productId)
      : catalogue.find((item) =>
          productSlug(item) === params.productId ||
          params.productId.endsWith(`-${item.id.slice(0, 8).toLowerCase()}`),
        );

    if (!product) throw notFound();

    const canonicalSlug = productSlug(product);
    if (params.productId !== canonicalSlug) {
      throw redirect({
        to: "/shop/$productId",
        params: { productId: canonicalSlug },
        replace: true,
        statusCode: 308,
      });
    }

    await context.queryClient.ensureQueryData(productQuery(product.id));
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      category: product.category,
      image: product.image_url,
      price: product.price,
      inStock: product.in_stock,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Product | Ngara Tech Hub" }, { name: "robots", content: "noindex" }] };

    const path = `/shop/${productSlug({ id: loaderData.id, name: loaderData.name })}`;
    const desc = loaderData.description?.slice(0, 155) || `${loaderData.name} at Ngara Tech Hub, Ngara, Nairobi. Order on WhatsApp.`;
    const img = loaderData.image?.startsWith("https://") ? loaderData.image : undefined;
    const canonicalUrl = `${SITE_URL}${path}`;
    const productJsonLd = {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${canonicalUrl}#product`,
      name: loaderData.name,
      description: desc,
      ...(img ? { image: [img] } : {}),
      sku: loaderData.id,
      category: loaderData.category,
      url: canonicalUrl,
      ...(loaderData.price !== null ? {
        offers: {
          "@type": "Offer",
          url: canonicalUrl,
          priceCurrency: "KES",
          price: loaderData.price,
          availability: `https://schema.org/${loaderData.inStock ? "InStock" : "OutOfStock"}`,
          seller: { "@id": `${SITE_URL}/#business` },
        },
      } : {}),
    };
    const breadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
        { "@type": "ListItem", position: 3, name: loaderData.name, item: canonicalUrl },
      ],
    };

    return {
      ...pageHead(path, `${loaderData.name} | Ngara Tech Hub Shop`, desc, img),
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(productJsonLd) },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbJsonLd) },
      ],
    };
  },
  notFoundComponent: () => (
    <section className="container-site py-24 text-center">
      <h1 className="display text-4xl">Product not found</h1>
      <Link to="/shop" className="mt-6 inline-block underline">Back to the shop</Link>
    </section>
  ),
  errorComponent: () => (
    <section className="container-site py-24 text-center">
      <h1 className="display text-4xl">Couldn't load this product</h1>
      <Link to="/shop" className="mt-6 inline-block underline">Back to the shop</Link>
    </section>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useLoaderData();
  const { data: p } = useSuspenseQuery(productQuery(id));
  const { data: catalogue } = useSuspenseQuery(productsQuery);
  const { add } = useCart();
  const navigate = useNavigate();
  if (!p) return null;
  const related = relatedProducts(p, catalogue);
  return (
    <section className="container-site pb-16 pt-10 md:pt-16">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Link to="/shop" className="hover:text-foreground">Shop</Link><span aria-hidden>›</span><Link to="/shop" search={{ category: p.category }} className="hover:text-foreground">{p.category}</Link><span aria-hidden>›</span><span aria-current="page" className="text-foreground">{p.name}</span></nav>
      <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-12">
        <div className="aspect-square overflow-hidden rounded-lg bg-surface">
          {p.image_url ? (
            <img src={p.image_url} alt={`${p.name} at Ngara Tech Hub, Nairobi`} fetchPriority="high" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-10 w-10" /></div>
          )}
        </div>
        <div className="min-w-0">
          <p className="eyebrow">{p.category}</p>
          <h1 className="display mt-3 text-4xl md:text-5xl">{p.name}</h1>
          <p className="mt-4 text-2xl font-bold">{formatKES(p.price)}</p>
          <p className={`mt-1 text-sm ${p.in_stock ? "text-muted-foreground" : "text-destructive"}`}>{p.in_stock ? "In stock" : "Out of stock"}</p>
          <div className="mt-3 flex flex-wrap gap-2">{connectorLabels(p).map((label) => <span key={label} className="rounded-sm border px-2 py-1 text-xs text-muted-foreground">{label}</span>)}</div>
          {p.description && <p className="mt-6 whitespace-pre-line text-muted-foreground">{p.description}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              disabled={!p.in_stock}
              onClick={() => { add({ id: p.id, name: p.name, price: p.price }); toast.success(`${p.name} added to cart`, { action: { label: "Continue browsing", onClick: () => { void navigate({ to: "/shop" }); } } }); void navigate({ to: "/cart" }); }}
              className="btn-lift inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" /> Add to Cart
            </Button>
            <a
              href={waLink(`Hello, I'd like to order: ${p.name} (${formatKES(p.price)})`)}
              target="_blank" rel="noreferrer"
              className="btn-lift inline-flex h-12 items-center justify-center gap-2 rounded-md bg-whatsapp px-6 font-semibold text-whatsapp-foreground"
            >
              <WhatsAppIcon /> Order on WhatsApp
            </a>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Ask us on WhatsApp about compatibility with your phone.</p>
        </div>
      </div>
      {related.length > 0 && <section className="mt-14 border-t pt-8"><h2 className="text-2xl font-bold">Complete your setup</h2><p className="mt-2 text-sm text-muted-foreground">Confirm compatibility with your phone before ordering.</p><div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3">{related.map((item) => <Link key={item.id} to="/shop/$productId" params={{ productId: productSlug(item) }} className="group min-w-0"><div className="aspect-square overflow-hidden rounded-lg bg-surface">{item.image_url ? <img src={item.image_url} alt={item.name} loading="lazy" className="h-full w-full object-contain transition-transform group-hover:scale-105" /> : <div className="grid h-full place-items-center text-muted-foreground"><ImageOff /></div>}</div><h3 className="mt-3 font-semibold group-hover:underline">{item.name}</h3><p className="mt-1 text-sm text-muted-foreground">{formatKES(item.price)}</p></Link>)}</div></section>}
    </section>
  );
}
