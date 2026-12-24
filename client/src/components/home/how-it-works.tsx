import { ClipboardList, CreditCard, Recycle, ShieldCheck, Truck } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/site/section-heading";

const steps = [
  {
    icon: ClipboardList,
    title: "Request a pickup",
    text: "Choose your waste categories, estimate the weight, and pick your area, date and time slot.",
  },
  {
    icon: ShieldCheck,
    title: "We approve and assign",
    text: "Our team reviews the request and assigns a collection operator who serves your area.",
  },
  {
    icon: Truck,
    title: "Scheduled collection",
    text: "The operator confirms the schedule, collects your waste and records the actual weight.",
  },
  {
    icon: CreditCard,
    title: "Pay for actual weight",
    text: "The bill is actual kg × the saved price per kg. Pay it securely online by card.",
  },
  {
    icon: Recycle,
    title: "Recycled and reported",
    text: "Your waste is processed at a recycling center, and you see how much was recycled.",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-muted/60 py-16 sm:py-20" aria-labelledby="how-heading">
      <div className="container-page">
        <SectionHeading
          eyebrow="How it works"
          title={<span id="how-heading">Five steps from your doorstep to recycling</span>}
          description="One request moves through clear stages, and you can follow each one from your dashboard."
        />

        <ol className="relative mt-14 grid gap-8 md:grid-cols-5 md:gap-5">
          {/* Connecting line on desktop */}
          <div
            aria-hidden="true"
            className="absolute top-7 right-[10%] left-[10%] hidden h-0.5 bg-gradient-to-r from-primary/20 via-primary/50 to-primary/20 md:block"
          />
          {steps.map(({ icon: Icon, title, text }, index) => (
            <Reveal key={title} delay={index * 0.08} className="relative">
              <li className="flex gap-4 md:flex-col md:items-center md:text-center">
                <div className="relative shrink-0">
                  <span className="grid size-14 place-items-center rounded-2xl bg-background text-primary shadow-md ring-1 ring-border">
                    <Icon className="size-6" />
                  </span>
                  <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-highlight text-xs font-bold text-highlight-foreground">
                    {index + 1}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
