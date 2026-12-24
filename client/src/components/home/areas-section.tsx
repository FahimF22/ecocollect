import { MapPin } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/site/section-heading";
import { getActiveAreas } from "@/lib/public-data";
import type { Area } from "@/types";

/** Active service areas from the database, grouped by city. */
export async function AreasSection() {
  const areas = await getActiveAreas();

  const byCity = areas.reduce<Record<string, Area[]>>((groups, area) => {
    (groups[area.city] ??= []).push(area);
    return groups;
  }, {});

  return (
    <section className="bg-secondary/50 py-16 sm:py-20" aria-labelledby="areas-heading">
      <div className="container-page">
        <SectionHeading
          eyebrow="Service areas"
          title={<span id="areas-heading">Where we collect today</span>}
          description="Choose one of these areas when you request a pickup. We add new neighbourhoods as our operator network grows."
        />

        {areas.length === 0 ? (
          <p className="mt-10 text-center text-muted-foreground">
            Service areas are being updated. Please check back soon.
          </p>
        ) : (
          <div className="mt-12 grid gap-6 md:grid-cols-2">
            {Object.entries(byCity).map(([city, cityAreas], index) => (
              <Reveal key={city} delay={index * 0.08} className="h-full">
                <div className="h-full rounded-2xl border bg-background p-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-semibold">{city}</h3>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
                      {cityAreas.length} {cityAreas.length === 1 ? "area" : "areas"}
                    </span>
                  </div>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {cityAreas.map((area) => (
                      <li
                        key={area._id}
                        title={area.description}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm"
                      >
                        <MapPin className="size-3.5 text-primary" />
                        {area.name}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
