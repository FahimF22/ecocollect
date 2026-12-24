import {
  Eye,
  HandCoins,
  HeartHandshake,
  ScanSearch,
  ShieldCheck,
  Target,
  Truck,
  UserRound,
  UserRoundCog,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import communityCleanup from "@/assets/images/community-cleanup.jpg";
import { CtaSection } from "@/components/home/cta-section";
import { ImpactSection } from "@/components/home/impact-section";
import { Reveal } from "@/components/motion/reveal";
import { PageHeader } from "@/components/site/page-header";
import { SectionHeading } from "@/components/site/section-heading";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Why EcoCollect exists, how the platform works for customers, operators and admins, and what we stand for.",
};

const values: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ScanSearch,
    title: "Transparency",
    text: "Every price, weight and status change is visible to the customer.",
  },
  {
    icon: HandCoins,
    title: "Fair pricing",
    text: "You pay for the actual weight collected at the price you agreed to.",
  },
  {
    icon: ShieldCheck,
    title: "Accountability",
    text: "Each pickup has an assigned operator and a recorded timeline.",
  },
  {
    icon: HeartHandshake,
    title: "Community",
    text: "Cleaner neighbourhoods happen when households and collectors work together.",
  },
];

const roles: { icon: LucideIcon; role: string; text: string; points: string[] }[] = [
  {
    icon: UserRound,
    role: "Customers",
    text: "Households and businesses who need waste collected.",
    points: [
      "Request pickups with several categories",
      "Track status and pay online",
      "See recycling results",
    ],
  },
  {
    icon: Truck,
    role: "Operators",
    text: "Collection staff created and assigned by our admin team.",
    points: [
      "Confirm schedules",
      "Record actual weight and proof",
      "Record recycling per category",
    ],
  },
  {
    icon: UserRoundCog,
    role: "Admins",
    text: "The team that runs the platform day to day.",
    points: [
      "Manage categories, prices and areas",
      "Approve requests and assign operators",
      "Monitor revenue and recycling",
    ],
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        crumb="About Us"
        eyebrow="About EcoCollect"
        title="Making recycling visible, one pickup at a time"
        description="Most waste collection is a black box. You hand over a bag and never learn what happened to it. EcoCollect was built to change that."
      />

      <section className="container-page py-16 sm:py-20">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <div className="relative overflow-hidden rounded-[2rem]">
              <Image
                src={communityCleanup}
                alt="Volunteers collecting recyclables in a forest"
                placeholder="blur"
                sizes="(min-width: 1024px) 45vw, 100vw"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </Reveal>
          <div className="space-y-6">
            <SectionHeading
              align="left"
              eyebrow="Our story"
              title="From a neighbourhood problem to a platform"
            />
            <div className="space-y-4 text-lg leading-relaxed text-muted-foreground">
              <p>
                In fast-growing cities like Dhaka and Chattogram, recyclable waste often ends up
                mixed with everything else. Households want to recycle, but there&apos;s no reliable
                way to get sorted waste to the right place, and no way to know if it was recycled at
                all.
              </p>
              <p>
                EcoCollect connects customers with a managed team of collection operators and
                partner recycling centers. Every request has a clear status, every kilo is weighed
                and billed fairly, and every pickup ends with a report of how much was recycled.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-2">
          <Reveal className="h-full">
            <div className="h-full rounded-2xl border bg-card p-7">
              <Target className="size-8 text-primary" />
              <h2 className="mt-4 text-2xl font-bold">Our mission</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                Make it effortless for every household and business to send sorted waste to
                recycling, and to see the result.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.08} className="h-full">
            <div className="h-full rounded-2xl border bg-card p-7">
              <Eye className="size-8 text-primary" />
              <h2 className="mt-4 text-2xl font-bold">Our vision</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                Cities where recyclable waste is treated as a resource and the share that gets
                recycled grows every year.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-muted/60 py-16 sm:py-20">
        <div className="container-page">
          <SectionHeading eyebrow="What we stand for" title="Four values behind every pickup" />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map(({ icon: Icon, title, text }, index) => (
              <Reveal key={title} delay={index * 0.06} className="h-full">
                <div className="h-full rounded-2xl border bg-background p-6 text-center">
                  <span className="mx-auto grid size-12 place-items-center rounded-full bg-secondary text-primary">
                    <Icon className="size-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <SectionHeading
          eyebrow="One platform, three roles"
          title="Everyone sees exactly what they need"
          description="Each role has its own dashboard, and the system makes sure nobody can open someone else's."
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {roles.map(({ icon: Icon, role, text, points }, index) => (
            <Reveal key={role} delay={index * 0.08} className="h-full">
              <div className="h-full rounded-2xl border bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-highlight text-highlight-foreground">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="text-xl font-semibold">{role}</h3>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{text}</p>
                <ul className="mt-4 space-y-2 text-sm">
                  {points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <ImpactSection />
      <div className="pt-20">
        <CtaSection />
      </div>
    </>
  );
}
