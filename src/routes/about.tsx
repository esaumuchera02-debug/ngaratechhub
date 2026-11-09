import { createFileRoute } from "@tanstack/react-router";
import shop from "@/assets/shop.jpg";
import printing from "@/assets/printing.jpg";
import accessories from "@/assets/accessories.jpg";
import { pageHead } from "@/lib/seo";
import { useFlowReveal } from "@/hooks/use-flow-reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    ...pageHead('/about', 'About Us — Ngara Tech Hub, Printing & Accessories Shop in Ngara, Nairobi', 'Learn about Ngara Tech Hub, a local Ngara, Nairobi business offering reliable printing, photocopying, branding and quality phone accessories.'),
  }),
  component: About,
});

const VALUES = [
  { t: "Accessibility", d: "Technology and print should be within reach of everyone — students, families and growing businesses." },
  { t: "Reliability", d: "We keep our word on quality, timelines and pricing so you can plan with confidence." },
  { t: "Craft", d: "Every print is checked, every accessory chosen with care. Details matter." },
  { t: "Community", d: "We're proudly part of Ngara, and we serve our neighbours like family." },
];

function About() {
  const flowRef = useFlowReveal<HTMLDivElement>();
  return (
    <div ref={flowRef}>
      <section className="container-site grid gap-12 pb-16 pt-16 md:pt-24 lg:grid-cols-2">
        <div>
          <p className="eyebrow">About us</p>
          <h1 className="display mt-3 text-5xl md:text-6xl">Practical tech. Reliable print. Right here in Ngara.</h1>
        </div>
        <div className="space-y-5 text-lg text-muted-foreground lg:pt-12">
          <p>Ngara Tech Hub is a neighbourhood shop built around two things people need every day: phone accessories that work, and printing that looks professional.</p>
          <p>We started with a simple idea — that getting a reliable charger, a protective case or a stack of business cards shouldn't mean crossing town or overpaying. So we brought it all under one roof, with honest advice and quick turnaround.</p>
        </div>
      </section>

      <section className="flow-reveal container-site">
        <img src={shop} alt="Inside the Ngara Tech Hub printing and phone accessories shop in Ngara, Nairobi" loading="lazy" width={1408} height={912} className="aspect-[16/8] w-full rounded-lg object-cover" />
      </section>

      <section className="flow-reveal container-site py-24">
        <p className="eyebrow">What we value</p>
        <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <div key={v.t} className="border-t pt-6">
              <span className="text-sm font-bold text-brand">0{i + 1}</span>
              <h3 className="mt-3 text-xl font-bold">{v.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{v.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flow-reveal container-site">
        <p className="eyebrow">Our space</p>
        <h2 className="display mt-3 text-3xl md:text-4xl">Where the work happens.</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <img src={printing} alt="Document printing and photocopy station in Ngara, Nairobi" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-lg object-cover" />
          <img src={accessories} alt="Phone chargers, earbuds and cases on display at Ngara Tech Hub" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-lg object-cover" />
        </div>
      </section>
    </div>
  );
}
