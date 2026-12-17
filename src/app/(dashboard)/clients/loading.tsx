import { Skeleton } from "@/components/ui/skeleton";
import { TableSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-5" aria-busy="true">
      <div>
        <Skeleton className="h-6 w-28" />
        <Skeleton className="mt-2 h-4 w-48" />
      </div>
      <TableSkeleton rows={10} />
    </div>
  );
}
