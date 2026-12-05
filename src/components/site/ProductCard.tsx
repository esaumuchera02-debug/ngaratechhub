import { Link, useNavigate } from "@tanstack/react-router";
import { ShoppingBag, ImageOff } from "lucide-react";
import { type Product, productSlug } from "@/lib/products";
import { formatKES, waLink } from "@/lib/business";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/site/WhatsAppIcon";
import { connectorLabels } from "@/lib/product-discovery";
import { toast } from "sonner";

export function ProductCard({ p }: { p: Product }) {
  const { add } = useCart();
  const navigate = useNavigate();
  return (
    <article className="group flex flex-col">
      <Link to="/shop/$productId" params={{ productId: productSlug(p) }} className="block rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
      <div className="aspect-square overflow-hidden rounded-lg bg-surface">
        {p.image_url ? (
          <img src={p.image_url} alt={`${p.name} — ${p.category ?? "phone accessory"} at Ngara Tech Hub, Nairobi`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground"><ImageOff className="h-8 w-8" /></div>
        )}
      </div>
      <p className="mt-4 text-xs font-medium text-muted-foreground">{p.category}</p>
      <h3 className="mt-1 line-clamp-2 font-semibold group-hover:underline">{p.name}</h3>
      </Link>
      <p className="mt-1 font-bold">{formatKES(p.price)}</p>
      <div className="mt-2 flex min-h-5 flex-wrap gap-1.5 text-xs"><span className={p.in_stock ? "font-medium text-whatsapp" : "font-medium text-destructive"}>{p.in_stock ? "In stock" : "Out of stock"}</span>{connectorLabels(p).map((label) => <span key={label} className="border-l pl-1.5 text-muted-foreground">{label}</span>)}</div>
      <div className="mt-3 flex gap-2">
        <Button
          disabled={!p.in_stock}
          onClick={() => {
            add({ id: p.id, name: p.name, price: p.price });
            toast.success(`${p.name} added to cart`, { action: { label: "Continue browsing", onClick: () => { void navigate({ to: "/shop" }); } } });
            void navigate({ to: "/cart" });
          }}
          aria-label={`Add ${p.name} to cart`}
          className="h-10 flex-1 gap-1.5 px-3 text-sm font-semibold"
        >
          <ShoppingBag className="h-4 w-4" /> Add
        </Button>
        <a
          href={waLink(`Hello, I'd like to order: ${p.name} (${formatKES(p.price)})`)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Order ${p.name} on WhatsApp`}
          className="btn-lift inline-flex items-center justify-center rounded-md bg-whatsapp px-3 text-whatsapp-foreground hover:opacity-95"
        >
          <WhatsAppIcon />
        </a>
      </div>
    </article>
  );
}
