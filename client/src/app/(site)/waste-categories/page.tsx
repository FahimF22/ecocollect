import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoriesExplorer } from "@/components/categories/categories-explorer";
import { CategoryCardSkeleton } from "@/components/site/category-card";
import { PageHeader } from "@/components/site/page-header";
import { getActiveCategories } from "@/lib/public-data";

export const metadata: Metadata = {
  title: "Waste categories",
  description:
    "See every waste category EcoCollect picks up, with accepted items and the price per kg.",
};

function ExplorerSkeleton() {
  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <CategoryCardSkeleton key={i} />
      ))}
    </div>
  );
}

export default async function WasteCategoriesPage() {
  const categories = await getActiveCategories();

  return (
    <>
      <PageHeader
        crumb="Categories"
        eyebrow="Waste categories"
        title="What we collect, and what it costs"
        description="Only active categories are listed. Prices are per kg of actual weight collected, and your request keeps the price shown when you submit it."
      />
      <section className="container-page py-12 sm:py-16">
        {categories.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-12 text-center text-muted-foreground">
            Categories are being updated. Please check back in a moment.
          </p>
        ) : (
          // useSearchParams (for ?category=) needs a Suspense boundary.
          <Suspense fallback={<ExplorerSkeleton />}>
            <CategoriesExplorer categories={categories} />
          </Suspense>
        )}
      </section>
    </>
  );
}
