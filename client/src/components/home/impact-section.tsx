import { CheckCircle2, MapPinned, Recycle, Weight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import { formatKg, formatNumber } from "@/lib/format";
import { getPublicOverview } from "@/lib/public-data";

/** Live totals calculated by the API from real collection and recycling records. */
export async function ImpactSection() {
  const stats = await getPublicOverview();

  const items = [
    { icon: Weight, label: "Waste collected", value: formatKg(stats?.totalCollectedKg) },
    { icon: Recycle, label: "Recycled", value: formatKg(stats?.totalRecycledKg) },
    {
      icon: CheckCircle2,
      label: "Pickups completed",
      value: formatNumber(stats?.completedRequests),
    },
    { icon: MapPinned, label: "Service areas", value: formatNumber(stats?.activeAreas) },
  ];

  return (
    <section
      className="relative overflow-hidden bg-sidebar py-16 text-sidebar-foreground sm:py-20"
      aria-labelledby="impact-heading"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 800 400"
        className="pointer-events-none absolute inset-0 h-full w-full text-sidebar-accent"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        stroke="currentColor"
      >
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse key={i} cx="700" cy="380" rx={120 + i * 70} ry={80 + i * 45} strokeWidth="1.2" />
        ))}
      </svg>

      <div className="relative container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <SectionHeading
          inverted
          align="left"
          eyebrow="Our impact"
          title={<span id="impact-heading">Numbers from real pickups, not estimates</span>}
          description="These totals are calculated from completed collections and recycling records on the platform. They update as operators record each pickup."
        />

        <dl className="grid grid-cols-2 gap-4">
          {items.map(({ icon: Icon, label, value }, index) => (
            <Reveal key={label} delay={index * 0.07}>
              <div className="rounded-2xl border border-sidebar-border bg-sidebar-accent/60 p-5 backdrop-blur sm:p-6">
                <Icon className="size-6 text-highlight" />
                <dd className="mt-4 font-heading text-3xl font-bold text-white sm:text-4xl">
                  {value}
                </dd>
                <dt className="mt-1 text-sm text-sidebar-foreground/70">{label}</dt>
              </div>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
