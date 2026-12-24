import { ArrowLeft, CalendarCheck2, Recycle, Route } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const highlights = [
  { icon: CalendarCheck2, text: "Book a pickup for the day and time slot that suits you" },
  { icon: Route, text: "Follow your request from approval to collection and payment" },
  { icon: Recycle, text: "See how much of every pickup was actually recycled" },
];

/** Contour-line artwork for the brand panel. */
function ContourArt() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 600"
      className="pointer-events-none absolute -right-40 -bottom-48 size-[42rem] text-sidebar-accent"
      fill="none"
      stroke="currentColor"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx="300"
          cy="300"
          r={40 + i * 32}
          strokeWidth="1.5"
          opacity={1 - i * 0.07}
        />
      ))}
      <path
        d="M210 390c0-110 70-180 200-190 0 125-75 195-170 195-20 0-30-2-30-5z"
        className="fill-highlight/15 stroke-highlight/40"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between xl:p-14">
        <ContourArt />
        <Logo inverted className="relative" />

        <div className="relative max-w-md space-y-7">
          <p className="text-xs font-semibold tracking-[0.22em] text-highlight uppercase">
            Smart waste collection
          </p>
          <h2 className="text-4xl leading-[1.05] font-bold text-white xl:text-5xl">
            From your doorstep to the recycling line.
          </h2>
          <ul className="space-y-4">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sidebar-foreground/85">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-highlight">
                  <Icon className="size-4" />
                </span>
                <span className="leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-sidebar-foreground/60">
          Secure card payments by Stripe · Verified collection teams
        </p>
      </aside>

      <main className="flex flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <Logo className="lg:invisible" />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
