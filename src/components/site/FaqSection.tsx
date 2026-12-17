import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BUSINESS } from "@/lib/business";

export const FAQS = [
  { q: "How do I send my documents for printing?", a: `Send your PDF, Word file or photo on WhatsApp to ${BUSINESS.phoneDisplay}, or bring it to the shop on a flash disk.` },
  { q: "How fast will my printing be ready?", a: "Ask us to confirm whether a simple job can be completed while you wait. Larger or special orders have a pickup time confirmed with the team." },
  { q: "What are your opening hours?", a: "We're open every day from 9:00 AM to 7:00 PM." },
  { q: "How can I pay?", a: `We accept ${BUSINESS.payments.join(", ")}.` },
  { q: "Where are you located?", a: "We're in Ngara, Nairobi. Use the Get Directions button on our Contact page for Google Maps directions." },
  { q: "Do you serve customers outside Ngara?", a: "Yes. Nairobi is our service area, not just Ngara. Customers across Nairobi can request our services. Printing orders can be collected in Ngara or sent by arranged delivery; design and motion projects are coordinated digitally." },
  { q: "How much does printing cost?", a: "Starting prices are on our Printing page — for example business cards from KES 10 each and black & white printing from KES 10 per page (colour KES 20). For other jobs, send us the details on WhatsApp and we'll confirm the price before we print." },
];

export function FaqSection() {
  return (
    <section className="flow-reveal container-site py-20">
      <p className="eyebrow">FAQ</p>
      <h2 className="display mt-3 text-3xl md:text-4xl">Questions we get a lot</h2>
      <Accordion type="single" collapsible className="mt-8 max-w-3xl">
        {FAQS.map((f, i) => (
          <AccordionItem key={f.q} value={`f${i}`}>
            <AccordionTrigger className="text-left font-semibold">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }),
        }}
      />
    </section>
  );
}
