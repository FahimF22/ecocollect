import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";
import { SITE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "The rules for using EcoCollect's waste pickup and recycling service.",
};

const sections: LegalSection[] = [
  {
    id: "accounts",
    title: "Accounts",
    body: (
      <>
        <p>
          You need an account to request a pickup. Public registration creates a customer account.
          Operator accounts are created only by our admin team, and nobody can change their own
          role.
        </p>
        <p>Keep your password private. You are responsible for requests made from your account.</p>
      </>
    ),
  },
  {
    id: "requests",
    title: "Pickup requests",
    body: (
      <ul>
        <li>Only active categories and service areas can be requested.</li>
        <li>
          Requests are reviewed by our team, who may approve and assign an operator, or reject the
          request with a reason.
        </li>
        <li>
          Please only include waste that matches the categories you selected. Hazardous waste that
          isn&apos;t listed may be refused at collection.
        </li>
      </ul>
    ),
  },
  {
    id: "pricing",
    title: "Pricing and payment",
    body: (
      <>
        <p>
          Each category has a price per kg. The price shown when you submit a request is saved with
          that request. The estimated fee is only a guide.
        </p>
        <p>
          <strong>
            Your final fee is the actual weight collected multiplied by the saved price
          </strong>
          , calculated by our system after collection. Payment is made online by card through
          Stripe. A request counts as paid only once the payment has been verified, and each request
          can be paid only once.
        </p>
      </>
    ),
  },
  {
    id: "cancellation",
    title: "Cancellation and rejection",
    body: (
      <p>
        You can cancel a request while it is Requested, Approved or Scheduled. Once waste has been
        collected, the request can no longer be cancelled. We may reject a request before
        collection, for example if the area or waste type can&apos;t be served, and we&apos;ll
        always tell you why.
      </p>
    ),
  },
  {
    id: "recycling",
    title: "Recycling",
    body: (
      <p>
        Collected waste is sent to recycling centers we work with. Not everything can be recycled.
        We report recycled and non-recycled weight per category so you can see the outcome.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Liability",
    body: (
      <p>
        We work hard to keep the service available and accurate but can&apos;t guarantee it will
        always be uninterrupted. Our liability for any pickup is limited to the amount you paid for
        it.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about these terms? Email {SITE.contact.email} or call {SITE.contact.phone}.
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      crumb="Terms & Conditions"
      title="Terms & Conditions"
      updated="25 December 2026"
      intro="By creating an account or requesting a pickup you agree to these terms. They are written to be short and readable."
      sections={sections}
    />
  );
}
