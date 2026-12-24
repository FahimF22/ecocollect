import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XIcon,
  YouTubeIcon,
} from "@/components/site/social-icons";
import { PUBLIC_NAV, SITE } from "@/lib/config";
import { getActiveCategories } from "@/lib/public-data";

const socials = [
  { href: SITE.social.facebook, label: "Facebook", icon: FacebookIcon },
  { href: SITE.social.x, label: "X", icon: XIcon },
  { href: SITE.social.instagram, label: "Instagram", icon: InstagramIcon },
  { href: SITE.social.linkedin, label: "LinkedIn", icon: LinkedInIcon },
  { href: SITE.social.youtube, label: "YouTube", icon: YouTubeIcon },
];

const quickLinks = [
  ...PUBLIC_NAV,
  { href: "/register", label: "Create an account" },
  { href: "/login", label: "Request a pickup" },
];

function FooterHeading({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-4 font-heading text-sm font-semibold tracking-[0.14em] text-white uppercase">
      {children}
    </h3>
  );
}

const linkClass = "text-sidebar-foreground/70 transition-colors hover:text-highlight";

/** Cached as a whole: category links and the copyright year change rarely. */
export async function Footer() {
  "use cache";
  cacheLife("hours");
  const categories = await getActiveCategories();

  return (
    <footer className="bg-sidebar text-sidebar-foreground">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr] lg:gap-12">
        <div className="space-y-5">
          <Logo inverted />
          <p className="max-w-xs text-sm leading-relaxed text-sidebar-foreground/70">
            {SITE.description}
          </p>
          <ul className="flex gap-2">
            {socials.map(({ href, label, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`EcoCollect on ${label}`}
                  className="grid size-9 place-items-center rounded-full bg-sidebar-accent text-sidebar-foreground transition-colors hover:bg-highlight hover:text-highlight-foreground"
                >
                  <Icon className="size-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label="Quick links">
          <FooterHeading>Quick links</FooterHeading>
          <ul className="space-y-2.5 text-sm">
            {quickLinks.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className={linkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Waste categories">
          <FooterHeading>Waste categories</FooterHeading>
          <ul className="space-y-2.5 text-sm">
            {categories.length === 0 && (
              <li>
                <Link href="/waste-categories" className={linkClass}>
                  View all categories
                </Link>
              </li>
            )}
            {categories.slice(0, 7).map((category) => (
              <li key={category._id}>
                <Link href={`/waste-categories?category=${category.slug}`} className={linkClass}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <FooterHeading>Contact</FooterHeading>
          <ul className="space-y-3 text-sm text-sidebar-foreground/70">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-highlight" />
              {SITE.contact.address}
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-highlight" />
              <a href={`mailto:${SITE.contact.email}`} className={linkClass}>
                {SITE.contact.email}
              </a>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-highlight" />
              <a href={SITE.contact.phoneHref} className={linkClass}>
                {SITE.contact.phone}
              </a>
            </li>
            <li className="flex gap-3">
              <Clock className="mt-0.5 size-4 shrink-0 text-highlight" />
              {SITE.contact.hours}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-sidebar-border">
        <div className="container-page flex flex-col items-center justify-between gap-3 pt-5 pb-24 text-sm text-sidebar-foreground/60 sm:flex-row sm:pb-5">
          <p>© {new Date().getFullYear()} EcoCollect. All rights reserved.</p>
          <ul className="flex gap-6">
            <li>
              <Link href="/privacy" className={linkClass}>
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/terms" className={linkClass}>
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
