import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { CategoryCard } from "@/components/site/category-card";
import { SectionHeading } from "@/components/site/section-heading";
import { Button } from "@/components/ui/button";
import { getActiveCategories } from "@/lib/public-data";

/** Every active category, straight from the database (cached for a few minutes). */
export async function CategoriesSection() {
  const categories = await getActiveCategories();

  return (
    <section className="container-page py-16 sm:py-20" aria-labelledby="categories-heading">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <SectionHeading
          align="left"
          eyebrow="What we collect"
          title={<span id="categories-heading">Waste categories we pick up</span>}
          description="Every category has a fixed price per kg. The price is saved when you submit a request, so later changes never affect it."
        />
        <Button asChild variant="outline" className="shrink-0 rounded-full">
          <Link href="/waste-categories">
            View all categories
            <ArrowRight />
          </Link>
        </Button>
      </div>

      {categories.length === 0 ? (
        <p className="mt-10 rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
          Categories are being updated. Please check back in a moment.
        </p>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category, index) => (
            <Reveal key={category._id} delay={(index % 4) * 0.06} className="h-full">
              <CategoryCard category={category} />
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
