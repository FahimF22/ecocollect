import { BadgeCheck, ChartPie, Clock4, LockKeyhole, ReceiptText, Scale } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/site/section-heading";

const reasons = [
  {
    icon: ReceiptText,
    title: "Prices you can see",
    text: "Every category shows its price per kg up front, and your request keeps that price even if it changes later.",
  },
  {
    icon: Scale,
    title: "Billed on actual weight",
    text: "Estimates are only a guide. Your final bill is calculated by the system from the weight actually collected.",
  },
  {
    icon: Clock4,
    title: "Live status tracking",
    text: "A timeline shows when your request was approved, scheduled, collected, paid and completed.",
  },
  {
    icon: BadgeCheck,
    title: "Verified operators",
    text: "Collections are handled by operators our admin team creates and assigns. There are no anonymous pickups.",
  },
  {
    icon: LockKeyhole,
    title: "Secure online payment",
    text: "Card payments run through Stripe and are verified by our server before a request is marked paid.",
  },
  {
    icon: ChartPie,
    title: "Real recycling reports",
    text: "See recycled and non-recycled weight per category, and which recycling center processed it.",
  },
];

export function WhyChooseUs() {
  return (
    <section className="container-page py-16 sm:py-20" aria-labelledby="why-heading">
      <SectionHeading
        eyebrow="Why EcoCollect"
        title={<span id="why-heading">Built on transparency, not guesswork</span>}
        description="Waste collection usually ends at the truck. We show you what happens next."
      />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {reasons.map(({ icon: Icon, title, text }, index) => (
          <Reveal key={title} delay={(index % 3) * 0.07} className="h-full">
            <div className="group h-full rounded-2xl border bg-card p-6 transition-colors hover:border-primary/40 hover:bg-secondary/40">
              <span className="grid size-12 place-items-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-6" />
              </span>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
