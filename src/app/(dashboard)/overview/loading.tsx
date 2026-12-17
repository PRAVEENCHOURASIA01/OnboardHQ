import { CardSkeleton, KpiSkeletonRow } from "@/components/shared/skeletons";

export default function Loading() {
  return (
    <div className="grid grid-cols-1 gap-5" aria-busy="true" aria-label="Loading dashboard">
      <KpiSkeletonRow />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="grid grid-cols-1 gap-5 xl:col-span-2">
          <CardSkeleton height={90} />
          <CardSkeleton height={220} />
        </div>
        <CardSkeleton height={420} />
      </div>
    </div>
  );
}
