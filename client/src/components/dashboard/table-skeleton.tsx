import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

/** Placeholder rows shown inside a <TableBody> while data loads. */
export function TableSkeleton({ rows = 6, columns }: { rows?: number; columns: number }) {
  return Array.from({ length: rows }, (_, row) => (
    <TableRow key={row} className="hover:bg-transparent">
      {Array.from({ length: columns }, (_, column) => (
        <TableCell key={column}>
          <Skeleton className={column === 0 ? "h-5 w-40" : "h-5 w-20"} />
        </TableCell>
      ))}
    </TableRow>
  ));
}
