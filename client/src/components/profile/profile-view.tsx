"use client";

import { CalendarDays, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { PageIntro } from "@/components/dashboard/page-intro";
import { QueryError } from "@/components/dashboard/query-error";
import { SectionCard } from "@/components/dashboard/section-card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/navigation";
import type { Profile } from "@/types";
import { AvatarUploader } from "./avatar-uploader";
import { ChangePasswordForm } from "./change-password-form";
import { ProfileDetailsForm } from "./profile-details-form";
import { useProfile } from "./use-profile";

const DETAILS_HINT: Record<Profile["role"], string> = {
  customer: "How we and your operators reach you",
  operator: "Shown to customers whose pickups you handle",
  admin: "Your name and contact number",
};

const INTRO: Record<Profile["role"], string> = {
  customer: "Keep your contact details and default pickup address up to date.",
  operator: "Your contact details and sign-in. Your service area is managed by an admin.",
  admin: "Your contact details and sign-in.",
};

function Fact({ icon: Icon, children }: { icon: typeof Mail; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

function SummaryCard({ profile }: { profile: Profile }) {
  const area = profile.area ? `${profile.area.name}, ${profile.area.city}` : null;
  return (
    <section className="rounded-xl border bg-card p-6">
      <AvatarUploader profile={profile} />
      <div className="mt-5 text-center">
        <h2 className="font-heading text-xl font-semibold">{profile.name}</h2>
        <Badge variant="secondary" className="mt-2">
          <ShieldCheck />
          {ROLE_LABEL[profile.role]}
        </Badge>
      </div>
      <ul className="mt-6 space-y-3 border-t pt-5 text-sm">
        <Fact icon={Mail}>{profile.email}</Fact>
        <Fact icon={Phone}>
          {profile.phone ?? <span className="text-muted-foreground">No phone number yet</span>}
        </Fact>
        {profile.role !== "admin" && (
          <Fact icon={MapPin}>
            {area ?? <span className="text-muted-foreground">No service area</span>}
            {profile.role === "operator" && (
              <span className="block text-xs text-muted-foreground">Assigned by an admin</span>
            )}
          </Fact>
        )}
        <Fact icon={CalendarDays}>Member since {formatDate(profile.createdAt)}</Fact>
      </ul>
    </section>
  );
}

function ProfileSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3" aria-busy="true" aria-label="Loading profile">
      <Skeleton className="h-96 rounded-xl" />
      <div className="space-y-6 lg:col-span-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

/** Profile page shared by customers, operators and admins. */
export function ProfileView() {
  const profile = useProfile();

  return (
    <>
      <PageIntro
        title="Your profile"
        description={profile.data ? INTRO[profile.data.role] : "Your contact details and sign-in."}
      />
      {profile.isError ? (
        <div className="rounded-xl border bg-card">
          <QueryError error={profile.error} onRetry={() => profile.refetch()} />
        </div>
      ) : !profile.data ? (
        <ProfileSkeleton />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="min-w-0">
            <SummaryCard profile={profile.data} />
          </div>
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <SectionCard title="Personal details" description={DETAILS_HINT[profile.data.role]}>
              <ProfileDetailsForm key={profile.data._id} profile={profile.data} />
            </SectionCard>
            <SectionCard title="Password" description="Change the password you sign in with">
              <ChangePasswordForm />
            </SectionCard>
          </div>
        </div>
      )}
    </>
  );
}
