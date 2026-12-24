"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Profile } from "@/types";

export const profileKey = ["profile"] as const;

/** The signed-in user's profile from the Express API. */
export function useProfile() {
  return useQuery({
    queryKey: profileKey,
    queryFn: () => api<Profile>("/users/me").then((res) => res.data),
  });
}
