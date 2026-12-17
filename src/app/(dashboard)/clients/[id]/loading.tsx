import { Skeleton } from "@/components/ui/skeleton";
import { CardSkeleton } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-5" aria-busy="true">
      <div>
        <Skeleton className="h-4 w-16" />
        <Skeleton className="mt-4 h-6 w-56" />
        <Skeleton className="mt-2 h-4 w-80" />
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="grid grid-cols-1 gap-5 xl:col-span-2">
          <CardSkeleton height={320} />
          <CardSkeleton height={160} />
        </div>
        <CardSkeleton height={360} />
      </div>
    </div>
  );
}
