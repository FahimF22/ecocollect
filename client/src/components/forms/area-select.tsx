"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api";
import type { Area } from "@/types";

/** Active service areas from the public API, cached for every picker on the page. */
export function useActiveAreas() {
  return useQuery({
    queryKey: ["areas", "active"],
    queryFn: () => api<Area[]>("/areas", { auth: false }).then((res) => res.data),
    staleTime: 60_000,
  });
}

/** Select value for "no area"; Radix Select does not allow an empty string. */
export const NO_AREA = "none";

interface AreaSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  /** Label of the "no area" option; pass null to require an area. */
  emptyLabel?: string | null;
}

/** Active service areas only: inactive ones cannot be assigned or chosen. */
export function AreaSelect({
  id,
  value,
  onChange,
  invalid,
  emptyLabel = "No specific area",
}: AreaSelectProps) {
  const areas = useActiveAreas();

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
        <SelectValue placeholder={areas.isPending ? "Loading areas…" : "Choose an area"} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel !== null && <SelectItem value={NO_AREA}>{emptyLabel}</SelectItem>}
        {(areas.data ?? []).map((area) => (
          <SelectItem key={area._id} value={area._id}>
            {area.name}, {area.city}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
