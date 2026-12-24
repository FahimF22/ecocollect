import { ArrowRight, CalendarCheck2, Check, Recycle, Scale } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { RequestPickupButton } from "@/components/site/request-pickup-button";
import { Button } from "@/components/ui/button";
import heroImage from "@/assets/images/hero-sorting.jpg";

const promises = [
  "Pay only for the weight we actually collect",
  "Track every step from request to recycling",
  "Sent to verified recycling centers",
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-40 size-[36rem] rounded-full bg-secondary blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 size-[28rem] translate-x-1/3 rounded-full bg-accent blur-3xl"
      />

      <div className="relative container-page grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-20">
        <div className="space-y-8">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-4 py-1.5 text-sm font-medium text-secondary-foreground backdrop-blur">
              <Recycle className="size-4 text-primary" />
              Doorstep pickup across Dhaka &amp; Chattogram
            </p>
          </Reveal>

          <Reveal delay={0.05}>
            <h1 className="text-4xl leading-[1.04] font-extrabold sm:text-5xl xl:text-6xl">
              Waste picked up. Weighed fairly.{" "}
              <span className="relative whitespace-nowrap text-primary">
                Recycled for real.
                <svg
                  aria-hidden="true"
                  viewBox="0 0 300 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-highlight"
                >
                  <path
                    d="M2 9C60 3 140 2 298 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Book a pickup for plastic, paper, glass, metal, e-waste and more. Our operators
              collect it from your door, weigh it in front of you and send it to recycling centers.
              You see exactly how much of it got a second life.
            </p>
          </Reveal>

          <Reveal delay={0.15} className="flex flex-wrap gap-3">
            <RequestPickupButton size="lg" className="h-12 rounded-full px-6 text-base" />
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-full bg-background/70 px-6 text-base"
            >
              <Link href="/services">
                Explore Services
                <ArrowRight />
              </Link>
            </Button>
          </Reveal>

          <Reveal delay={0.2}>
            <ul className="grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-1">
              {promises.map((promise) => (
                <li key={promise} className="flex items-center gap-2.5">
                  <span className="grid size-5 place-items-center rounded-full bg-success/15 text-success">
                    <Check className="size-3.5" />
                  </span>
                  {promise}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={0.1} y={32} className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border-8 border-background shadow-2xl shadow-primary/15 lg:aspect-[5/6]">
            <Image
              src={heroImage}
              alt="Volunteers sorting paper and plastic for recycling"
              fill
              priority
              placeholder="blur"
              sizes="(min-width: 1024px) 40vw, 90vw"
              className="object-cover"
            />
          </div>

          {/* Product preview chips (illustrative, not live data) */}
          <div className="absolute top-8 -left-3 flex items-center gap-3 rounded-2xl border bg-background/95 p-3 pr-5 shadow-xl backdrop-blur sm:-left-8">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <CalendarCheck2 className="size-5" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Pickup status</p>
              <p className="text-sm font-semibold">Scheduled · 10:00 - 12:00</p>
            </div>
          </div>
          <div className="absolute -right-3 bottom-10 flex items-center gap-3 rounded-2xl border bg-background/95 p-3 pr-5 shadow-xl backdrop-blur sm:-right-6">
            <span className="grid size-10 place-items-center rounded-xl bg-highlight text-highlight-foreground">
              <Scale className="size-5" />
            </span>
            <div>
              <p className="text-xs text-muted-foreground">Final bill</p>
              <p className="text-sm font-semibold">Actual kg × saved price</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
