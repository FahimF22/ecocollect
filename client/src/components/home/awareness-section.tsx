import { Droplets, Leaf, PlugZap, Sun } from "lucide-react";
import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import sortedBins from "@/assets/images/sorted-bins.jpg";

const tips = [
  {
    icon: Droplets,
    title: "Rinse before you bin",
    text: "A quick rinse of bottles, tins and tubs keeps the whole batch clean enough to recycle.",
  },
  {
    icon: Sun,
    title: "Keep paper dry",
    text: "Wet or greasy paper can't be pulped. Store newspapers and boxes flat and dry.",
  },
  {
    icon: PlugZap,
    title: "Never mix e-waste",
    text: "Batteries and electronics contain hazardous parts. Keep them separate from other waste.",
  },
  {
    icon: Leaf,
    title: "Compost food scraps",
    text: "Kitchen waste makes great compost when it isn't mixed with plastic or glass.",
  },
];

const facts = [
  { value: "∞", text: "Glass can be recycled again and again without losing quality" },
  { value: "~95%", text: "Less energy to make aluminium from recycled cans than from raw ore" },
  { value: "100s", text: "of years for many plastics to break down in a landfill" },
];

export function AwarenessSection() {
  return (
    <section className="container-page py-16 sm:py-20" aria-labelledby="awareness-heading">
      <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
        <Reveal className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem]">
            <Image
              src={sortedBins}
              alt="Separate recycling boxes for glass, paper and plastic"
              fill
              placeholder="blur"
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
          </div>
          <div className="relative mt-4 grid grid-cols-3 gap-2 rounded-2xl border bg-background p-3 shadow-xl sm:absolute sm:right-10 sm:-bottom-6 sm:left-10 sm:mt-0">
            {facts.map((fact) => (
              <div key={fact.value} className="rounded-xl bg-muted/70 p-3 text-center">
                <p className="font-heading text-xl font-bold text-primary sm:text-2xl">
                  {fact.value}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground sm:text-xs">
                  {fact.text}
                </p>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="space-y-8 pt-6 lg:pt-0">
          <SectionHeading
            align="left"
            eyebrow="Recycling awareness"
            title={<span id="awareness-heading">Sort it right, and more of it gets recycled</span>}
            description="Recycling works best when waste arrives clean and separated. Four habits make the biggest difference."
          />
          <ul className="grid gap-4 sm:grid-cols-2">
            {tips.map(({ icon: Icon, title, text }, index) => (
              <Reveal key={title} delay={index * 0.06} className="h-full">
                <li className="flex h-full gap-4 rounded-2xl border bg-card p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
