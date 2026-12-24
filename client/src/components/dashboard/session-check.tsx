"use client";

import { useQuery } from "@tanstack/react-query";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage } from "@/lib/api";

interface Profile {
  name: string;
  email: string;
  role: string;
  phone?: string;
}

/**
 * Temporary dashboard content: proves the browser → Better Auth JWT → Express
 * chain works. Replaced by the real dashboards in later phases.
 */
export function SessionCheck({ title }: { title: string }) {
  const profile = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => api<Profile>("/users/me").then((res) => res.data),
  });

  return (
    <div className="container-page py-10">
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>Profile loaded from the EcoCollect API with your token.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile.isPending && <Skeleton className="h-16 w-full" />}
          {profile.isError && <p className="text-destructive">{errorMessage(profile.error)}</p>}
          {profile.data && (
            <div className="space-y-1">
              <p className="font-medium">{profile.data.name}</p>
              <p className="text-sm text-muted-foreground">
                {profile.data.email} · {profile.data.phone ?? "no phone"}
              </p>
              <Badge variant="secondary" className="capitalize">
                {profile.data.role}
              </Badge>
            </div>
          )}
          <SignOutButton />
        </CardContent>
      </Card>
    </div>
  );
}
