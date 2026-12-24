import {
  ArrowRight,
  BarChart3,
  Building2,
  Check,
  Cpu,
  House,
  PackageOpen,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import collectionTruck from "@/assets/images/collection-truck.jpg";
import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/site/page-header";
import { RequestPickupButton } from "@/components/site/request-pickup-button";
import { SectionHeading } from "@/components/site/section-heading";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import { getActiveCategories } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Doorstep waste pickup for homes and businesses, e-waste collection, bulk clearance and recycling reports.",
};

const services: { icon: LucideIcon; title: string; text: string; points: string[] }[] = [
  {
    icon: House,
    title: "Household pickup",
    text: "Scheduled doorstep collection of sorted recyclables from flats and houses.",
    points: ["Pick a date and 2-hour slot", "Mix several categories in one request"],
  },
  {
    icon: Building2,
    title: "Business & office pickup",
    text: "Regular collection for offices, shops and restaurants that produce more waste.",
    points: ["Larger loads in one visit", "Per-pickup billing by actual weight"],
  },
  {
    icon: Cpu,
    title: "E-waste collection",
    text: "Phones, chargers, laptops and small electronics, handled separately and safely.",
    points: ["Kept apart from other waste", "Sent to a specialised facility"],
  },
  {
    icon: PackageOpen,
    title: "Bulk & move-out clearance",
    text: "Moving or decluttering? Clear boxes of paper, clothes and household scrap in one go.",
    points: ["Add notes for heavy items", "Photos help us plan the visit"],
  },
  {
    icon: Sprout,
    title: "Organic waste composting",
    text: "Kitchen and garden waste turned into compost instead of going to a landfill.",
    points: ["No packaging mixed in", "Composted at partner yards"],
  },
  {
    icon: BarChart3,
    title: "Recycling reports",
    text: "See what happened to every pickup: recycled and non-recycled weight per category.",
    points: ["Recycling center for each category", "Full status timeline"],
  },
];

export default async function ServicesPage() {
  const categories = await getActiveCategories();

  return (
    <>
      <PageHeader
        crumb="Services"
        eyebrow="Our services"
        title="Pickup services for every kind of recyclable"
        description="One simple process for homes and businesses: request online, we collect and weigh, you pay for the actual weight, and we report how it was recycled."
      >
        <RequestPickupButton size="lg" className="h-12 rounded-full px-6 text-base" />
      </PageHeader>

      <section className="container-page py-16 sm:py-20" aria-label="Services">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map(({ icon: Icon, title, text, points }, index) => (
            <Reveal key={title} delay={(index % 3) * 0.07} className="h-full">
              <article className="flex h-full flex-col rounded-2xl border bg-card p-6 shadow-xs">
                <span className="grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">
                  <Icon className="size-6" />
                </span>
                <h2 className="mt-5 text-xl font-semibold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                <ul className="mt-4 flex-1 space-y-2">
                  {points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      {point}
                    </li>
                  ))}
                </ul>
                <RequestPickupButton
                  variant="outline"
                  label="Request Pickup"
                  className="mt-6 w-full"
                />
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-muted/60 py-16 sm:py-20" aria-labelledby="handled-heading">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="space-y-8">
            <SectionHeading
              align="left"
              eyebrow="Categories we handle"
              title={<span id="handled-heading">Choose one or more in a single request</span>}
              description="The list below is live. Inactive categories are hidden and can't be requested."
            />
            {categories.length === 0 ? (
              <p className="text-muted-foreground">Categories are being updated.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {categories.map((category) => (
                  <li key={category._id}>
                    <Link
                      href={`/waste-categories?category=${category.slug}`}
                      className="flex items-center justify-between gap-3 rounded-xl border bg-background px-4 py-3 transition-colors hover:border-primary/50"
                    >
                      <span className="font-medium">{category.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {formatBDT(category.pricePerKg)}/kg
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild variant="link" className="px-0">
              <Link href="/waste-categories">
                See accepted items for each category
                <ArrowRight />
              </Link>
            </Button>
          </div>

          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem]">
              <Image
                src={collectionTruck}
                alt="A collection worker loading waste onto a truck"
                placeholder="blur"
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-background/95 p-5 backdrop-blur">
                <p className="text-sm font-semibold text-primary">How your bill is calculated</p>
                <p className="mt-1 font-heading text-lg font-bold">
                  Final fee = Σ (actual kg × saved price per kg)
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Calculated by our server after collection. Operators can&apos;t change prices or
                  enter amounts.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
