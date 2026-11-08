import { useReveal } from "@/hooks/use-reveal";

export type Audience = { title: string; text: string; img: string; alt: string };

/** Image-led audience cards: 1 column on phones, 2×2 from tablet up. */
export function AudienceGrid({ items }: { items: Audience[] }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className="mt-10 grid gap-6 sm:grid-cols-2 lg:gap-8">
      {items.map((a) => (
        <article key={a.title} className="svc-card group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
          <div className="aspect-[4/3] overflow-hidden bg-surface">
            <img src={a.img} alt={a.alt} loading="lazy" decoding="async" width={944} height={704} className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-1 flex-col p-6 md:p-7">
            <h3 className="text-lg font-bold md:text-xl">{a.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground md:text-base">{a.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
