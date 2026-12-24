"use client";

import { Check, Info, Search, X } from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { RequestPickupButton } from "@/components/site/request-pickup-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/format";
import type { Category } from "@/types";

export function CategoriesExplorer({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState("");

  // The open category lives in the URL (?category=slug) so it can be linked to.
  const selectedSlug = searchParams.get("category");
  const selected = categories.find((c) => c.slug === selectedSlug) ?? null;

  const setSelected = (slug: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (slug) params.set("category", slug);
    else params.delete("category");
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.acceptedExamples.some((example) => example.toLowerCase().includes(q)),
    );
  }, [categories, query]);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, e.g. bottles, laptop, newspaper"
            aria-label="Search categories"
            className="h-10 rounded-full bg-background pl-9"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {filtered.length} of {categories.length} categories
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed p-12 text-center">
          <p className="font-medium">No category matches “{query}”.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different word, or ask our assistant which category your item belongs to.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((category) => (
            <article
              key={category._id}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-shadow hover:shadow-lg"
            >
              <button
                type="button"
                onClick={() => setSelected(category.slug)}
                className="relative aspect-[16/10] overflow-hidden bg-muted text-left"
                aria-label={`View details for ${category.name}`}
              >
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl font-semibold">{category.name}</h2>
                  <Badge className="shrink-0 bg-highlight text-highlight-foreground">
                    {formatBDT(category.pricePerKg)}/kg
                  </Badge>
                </div>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                  {category.description}
                </p>
                <ul className="mt-4 flex flex-1 flex-wrap content-start gap-1.5">
                  {category.acceptedExamples.slice(0, 3).map((example) => (
                    <li
                      key={example}
                      className="rounded-full bg-secondary px-2.5 py-1 text-xs text-secondary-foreground"
                    >
                      {example}
                    </li>
                  ))}
                  {category.acceptedExamples.length > 3 && (
                    <li className="rounded-full px-1 py-1 text-xs text-muted-foreground">
                      +{category.acceptedExamples.length - 3} more
                    </li>
                  )}
                </ul>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => setSelected(category.slug)}>
                    <Info />
                    Details
                  </Button>
                  <RequestPickupButton categoryId={category._id} label="Request" />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className="max-h-[90svh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
            <div className="relative aspect-[16/8] w-full bg-muted">
              <Image
                src={selected.image}
                alt={selected.name}
                fill
                sizes="(min-width: 640px) 672px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="space-y-5 p-6">
              <DialogHeader className="text-left">
                <div className="flex flex-wrap items-center gap-3">
                  <DialogTitle className="font-heading text-2xl">{selected.name}</DialogTitle>
                  <Badge className="bg-highlight text-highlight-foreground">
                    {formatBDT(selected.pricePerKg)} per kg
                  </Badge>
                </div>
                <DialogDescription className="text-base leading-relaxed">
                  {selected.description}
                </DialogDescription>
              </DialogHeader>
              <div>
                <h3 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
                  Accepted items
                </h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {selected.acceptedExamples.map((example) => (
                    <li key={example} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-success" />
                      {example}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
                You pay {formatBDT(selected.pricePerKg)} for every kg we actually collect. The price
                is saved with your request, so later price changes never affect it.
              </p>
              <DialogFooter>
                <RequestPickupButton
                  categoryId={selected._id}
                  label={`Request ${selected.name} pickup`}
                  className="w-full sm:w-auto"
                />
              </DialogFooter>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
