import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { RequestPickupButton } from "@/components/site/request-pickup-button";
import { Button } from "@/components/ui/button";

export function CtaSection() {
  return (
    <section className="container-page pb-20">
      <Reveal>
        <div className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-12 text-primary-foreground sm:px-12 sm:py-16">
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            className="pointer-events-none absolute -top-24 -right-24 size-96 text-primary-foreground/10"
            fill="none"
            stroke="currentColor"
          >
            {Array.from({ length: 6 }, (_, i) => (
              <circle key={i} cx="200" cy="200" r={40 + i * 30} strokeWidth="2" />
            ))}
          </svg>
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-bold text-primary-foreground sm:text-4xl">
                Got a pile of recyclables at home?
              </h2>
              <p className="text-lg text-primary-foreground/80">
                Request a pickup in a couple of minutes. We&apos;ll collect it, weigh it and tell
                you exactly how much was recycled.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <RequestPickupButton
                size="lg"
                className="h-12 rounded-full bg-highlight px-6 text-base text-highlight-foreground hover:bg-highlight/90"
              />
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 rounded-full border-primary-foreground/30 bg-transparent px-6 text-base text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                <Link href="/register">Create free account</Link>
              </Button>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
