import { CardSkeleton, KpiSkeletonRow } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-5" aria-busy="true">
      <KpiSkeletonRow count={6} />
      <CardSkeleton height={280} />
    </div>
  );
}
