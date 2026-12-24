/** Express API base URL (public, safe for the browser). */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api").replace(
  /\/$/,
  "",
);

export const SITE = {
  name: "EcoCollect",
  tagline: "Smart waste collection & recycling",
  description:
    "EcoCollect picks up sorted waste from homes and businesses, weighs it fairly and sends it to verified recycling centers, so you can see exactly what gets a second life.",
  contact: {
    email: "hello@ecocollect.app",
    phone: "+880 1700-000000",
    phoneHref: "tel:+8801700000000",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    hours: "Saturday – Thursday, 8:00 am – 6:00 pm",
  },
  social: {
    facebook: "https://www.facebook.com/",
    x: "https://x.com/",
    instagram: "https://www.instagram.com/",
    linkedin: "https://www.linkedin.com/",
    youtube: "https://www.youtube.com/",
  },
} as const;

export const PUBLIC_NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Categories" },
] as const;

/** Pickup windows (must match the server's TIME_SLOTS). */
export const TIME_SLOTS = [
  "08:00 - 10:00",
  "10:00 - 12:00",
  "12:00 - 14:00",
  "14:00 - 16:00",
  "16:00 - 18:00",
] as const;

/** Pickup request rules (must match the server's REQUEST_RULES). */
export const REQUEST_RULES = {
  maxCategories: 10,
  minItemWeightKg: 0.1,
  maxItemWeightKg: 1000,
  minTotalWeightKg: 5,
  minDaysAhead: 1,
  maxDaysAhead: 30,
  maxNoteLength: 500,
} as const;
