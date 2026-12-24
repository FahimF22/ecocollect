"use client";

import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { clearApiToken } from "@/lib/api";
import { signOut } from "@/lib/auth-client";

/** Sign out, forget cached API data and return to the home page. */
export function useSignOut() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);

  const run = async () => {
    setPending(true);
    const { error } = await signOut();
    setPending(false);
    if (error) {
      toast.error(error.message ?? "Could not sign out. Please try again.");
      return;
    }
    clearApiToken();
    queryClient.clear();
    toast.success("You have been signed out");
    router.replace("/");
    router.refresh();
  };

  return { signOut: run, pending };
}

export function SignOutButton(props: ComponentProps<typeof Button>) {
  const { signOut: run, pending } = useSignOut();
  return (
    <Button variant="outline" onClick={run} disabled={pending} {...props}>
      {pending ? <Spinner /> : <LogOut />}
      Sign out
    </Button>
  );
}
