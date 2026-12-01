import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ImageOff, ShoppingBag } from "lucide-react";
import { productQuery } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { pageHead } from "@/lib/seo";

const UUID = /^[0-9a-f-]{36}$/i;

export const Route = createFileRoute("/shop_/$productId")({
  loader: async ({ context, params }) => {
    if (!UUID.test(params.productId)) throw notFound();
    const p = await context.queryClient.ensureQueryData(productQuery(params.productId));
    if (!p) throw notFound();
    return { name: p.name, description: p.description, image: p.image_url };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "Product | Ngara Tech Hub" }, { name: "robots", content: "noindex" }] };
    const desc = loaderData.description?.slice(0, 155) || `${loaderData.name} at Ngara Tech Hub, Ngara, Nairobi. Order on WhatsApp.`;
    const img = loaderData.image?.startsWith("https://") ? loaderData.image : undefined;
    return pageHead(`/shop/${params.productId}`, `${loaderData.name} | Ngara Tech Hub Shop`, desc, img);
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
  const { productId } = Route.useParams();
  const { data: p } = useSuspenseQuery(productQuery(productId));
  const { add } = useCart();
  const navigate = useNavigate();
  if (!p) return null;
  return (
    <section className="container-site pb-16 pt-10 md:pt-16">
      <Link to="/shop" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to shop
      </Link>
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
          {p.description && <p className="mt-6 whitespace-pre-line text-muted-foreground">{p.description}</p>}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              disabled={!p.in_stock}
              onClick={() => { add({ id: p.id, name: p.name, price: p.price }); void navigate({ to: "/cart" }); }}
              className="btn-lift inline-flex h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-40"
            >
              <ShoppingBag className="h-4 w-4" /> Add to Cart
            </button>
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
    </section>
  );
}
