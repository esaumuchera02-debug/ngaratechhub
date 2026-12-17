import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BUSINESS } from "@/lib/business";
import { serviceFaqs } from "@/lib/service-faqs";

export function ServiceLocalFaq({ serviceName }: { serviceName: string }) {
  const faqs = serviceFaqs(serviceName);
  return (
    <section aria-labelledby="service-local-faq-title" className="container-site py-12 md:py-16">
      <p className="eyebrow">Local help · Ngara, Nairobi</p>
      <h2 id="service-local-faq-title" className="display mt-3 text-2xl md:text-3xl">{serviceName} near me in Ngara</h2>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">Planning a visit to Ngara Tech Hub? Find answers about ordering, turnaround, files and finding our shop.</p>
      <Accordion type="single" collapsible className="mt-6 max-w-3xl">
        {faqs.map((faq, index) => (
          <AccordionItem key={faq.q} value={"service-faq-" + index}>
            <AccordionTrigger className="text-left font-semibold">{faq.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{faq.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={BUSINESS.directions} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground hover:opacity-90">Get directions to Ngara Tech Hub</a>
        <a href={"https://wa.me/" + BUSINESS.whatsapp + "?text=" + encodeURIComponent("Hello Ngara Tech Hub, I have a question about " + serviceName + ".")} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-md border px-4 py-2.5 text-sm font-semibold hover:bg-secondary">WhatsApp {BUSINESS.phoneDisplay}</a>
      </div>
    </section>
  );
}
