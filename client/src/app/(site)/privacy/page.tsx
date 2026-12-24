import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How EcoCollect collects, uses and protects your personal information.",
};

const sections: LegalSection[] = [
  {
    id: "information",
    title: "Information we collect",
    body: (
      <>
        <p>We only collect what we need to run pickups and payments:</p>
        <ul>
          <li>
            <strong>Account details:</strong> your name, email address, phone number and, if you
            sign in with Google, your Google profile name and photo.
          </li>
          <li>
            <strong>Pickup details:</strong> addresses, service area, preferred dates, waste
            categories, estimated and actual weights, notes and photos you upload.
          </li>
          <li>
            <strong>Payment records:</strong> amount, status and the transaction reference from our
            payment provider. We never see or store your full card number.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "use",
    title: "How we use it",
    body: (
      <ul>
        <li>To schedule, collect and bill your pickups.</li>
        <li>To let our admin team assign an operator who serves your area.</li>
        <li>To send you in-app notifications about your requests and payments.</li>
        <li>To produce anonymous, aggregated statistics such as total waste recycled.</li>
      </ul>
    ),
  },
  {
    id: "sharing",
    title: "Who can see your data",
    body: (
      <>
        <p>
          Your pickup details are visible to the admin team and to the operator assigned to your
          request, only for as long as they need them to complete it. Other customers can never see
          your requests.
        </p>
        <p>
          We use trusted providers to run the service: Stripe for card payments, Cloudinary for
          image storage, Google for optional sign-in and AI assistance, and MongoDB Atlas for our
          database. We do not sell your data.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect it",
    body: (
      <ul>
        <li>Passwords are stored only as one-way hashes.</li>
        <li>Every API request is checked for a valid sign-in, the right role and ownership.</li>
        <li>Payments are verified directly with Stripe before a request is marked as paid.</li>
      </ul>
    ),
  },
  {
    id: "rights",
    title: "Your choices",
    body: (
      <p>
        You can update your profile at any time from your dashboard. To delete your account or get a
        copy of your data, email us at{" "}
        <a href={`mailto:${SITE.contact.email}`} className="text-primary underline">
          {SITE.contact.email}
        </a>
        . We keep payment and collection records for as long as the law requires.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about this policy? Write to {SITE.contact.email} or call {SITE.contact.phone}.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      crumb="Privacy Policy"
      title="Privacy Policy"
      updated="25 December 2026"
      intro="This policy explains what information EcoCollect collects when you use the platform, why we need it and how we keep it safe."
      sections={sections}
    />
  );
}
