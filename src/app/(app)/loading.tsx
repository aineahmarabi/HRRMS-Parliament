import { SkMetrics, SkPage, SkPanel, Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <div className="space-y-5">
        <div className="card p-6 sm:p-8">
          <Skeleton className="h-3 w-56" /><Skeleton className="mt-3 h-4 w-32" />
          <Skeleton className="mt-4 h-8 w-full max-w-3xl" /><Skeleton className="mt-2 h-8 w-2/3" />
          <div className="mt-6 flex gap-2"><Skeleton className="h-10 w-36" /><Skeleton className="h-10 w-36" /><Skeleton className="h-10 w-28" /></div>
        </div>
        <SkMetrics />
        <div className="grid gap-5 lg:grid-cols-5"><SkPanel rows={6} className="lg:col-span-3" /><SkPanel rows={5} className="lg:col-span-2" /></div>
        <div className="card p-6"><Skeleton className="h-5 w-40" /><Skeleton className="mt-5 h-16 w-full" /></div>
      </div>
    </SkPage>
  );
}
