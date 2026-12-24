import { SectionHeading } from "@/components/site/section-heading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const faqs = [
  {
    q: "How is the pickup fee calculated?",
    a: "Each category has a price per kg. When you request a pickup we show an estimate (estimated kg × price). After collection, the system calculates the final bill from the actual weight the operator recorded, using the price saved in your request.",
  },
  {
    q: "What if the actual weight is different from my estimate?",
    a: "That's normal. Your estimate is only a guide. You always pay for the actual weight collected, whether it is more or less than you expected.",
  },
  {
    q: "When do I pay?",
    a: "After the operator collects your waste and the final bill is ready, the request shows “Awaiting payment”. You pay online by card from your dashboard, and the request is marked paid only after our server verifies the payment.",
  },
  {
    q: "Can I cancel a request?",
    a: "Yes, as long as the waste hasn't been collected. You can cancel while the request is Requested, Approved or Scheduled.",
  },
  {
    q: "Which areas do you serve?",
    a: "The request form only lists areas we currently serve. If yours isn't there yet, we're working on it. Check back soon.",
  },
  {
    q: "How do I know my waste was recycled?",
    a: "Once processing is finished, each request shows recycled and non-recycled weight per category and the recycling center that handled it.",
  },
];

export function FaqSection() {
  return (
    <section className="container-page py-16 sm:py-20" aria-labelledby="faq-heading">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading
          align="left"
          eyebrow="FAQ"
          title={<span id="faq-heading">Questions people ask before their first pickup</span>}
          description="Can't find your answer? Ask our assistant in the chat, or email us."
        />
        <Accordion type="single" collapsible className="rounded-2xl border bg-card px-5">
          {faqs.map((faq, index) => (
            <AccordionItem key={faq.q} value={`item-${index}`}>
              <AccordionTrigger className="text-left text-base font-semibold">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
