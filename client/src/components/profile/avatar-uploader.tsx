"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/site/user-menu";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { api, errorMessage } from "@/lib/api";
import { IMAGE_RULES, imageFileSchema } from "@/lib/validations/image";
import type { Profile } from "@/types";
import { profileKey } from "./use-profile";

/** Profile photo with upload (JPG, PNG or WebP, up to 4 MB) and remove. */
export function AvatarUploader({ profile }: { profile: Profile }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const saved = (res: { data: Profile; message: string }, message: string) => {
    queryClient.setQueryData(profileKey, res.data);
    toast.success(message);
    router.refresh(); // the header avatar is rendered on the server
  };

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("image", file);
      form.append("purpose", "avatar");
      const { data } = await api<{ url: string }>("/uploads/image", { method: "POST", body: form });
      return api<Profile>("/users/me", { method: "PATCH", body: { image: data.url } });
    },
    onSuccess: (res) => saved(res, "Profile photo updated"),
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: () => api<Profile>("/users/me", { method: "PATCH", body: { image: null } }),
    onSuccess: (res) => saved(res, "Profile photo removed"),
    onError: (error) => toast.error(errorMessage(error)),
  });

  const choose = (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    const check = imageFileSchema.safeParse(file);
    if (!check.success) {
      toast.error(check.error.issues[0]?.message ?? "Choose a valid image");
      return;
    }
    upload.mutate(file);
  };

  const busy = upload.isPending || remove.isPending;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <UserAvatar
          user={profile}
          className="size-28 ring-4 ring-primary/10"
          fallbackClassName="text-3xl"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-label="Upload a new photo"
          className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow transition hover:bg-primary/90 disabled:opacity-60"
        >
          {upload.isPending ? <Spinner /> : <Camera className="size-4" />}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_RULES.accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => choose(event.target.files?.[0])}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
        >
          {upload.isPending ? "Uploading…" : "Change photo"}
        </Button>
        {profile.image && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => remove.mutate()}
            disabled={busy}
          >
            {remove.isPending ? <Spinner /> : <Trash2 />}
            Remove
          </Button>
        )}
      </div>
      <p className="text-center text-xs text-muted-foreground">JPG, PNG or WebP, up to 4 MB</p>
    </div>
  );
}
