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
import { NO_AREA } from "./operator-schemas";

interface AreaSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
}

/** Active service areas (operators can only be assigned to active ones). */
export function AreaSelect({ id, value, onChange, invalid }: AreaSelectProps) {
  const areas = useQuery({
    queryKey: ["areas", "active"],
    queryFn: () => api<Area[]>("/areas", { auth: false }).then((res) => res.data),
    staleTime: 60_000,
  });

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-invalid={invalid} className="w-full">
        <SelectValue placeholder="Choose an area" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NO_AREA}>No specific area</SelectItem>
        {(areas.data ?? []).map((area) => (
          <SelectItem key={area._id} value={area._id}>
            {area.name}, {area.city}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
