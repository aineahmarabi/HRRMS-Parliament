import { SkPage, SkPageHeader, SkSection, SkTabs, Skeleton } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} actions={3} />
      <div className="mb-6 flex gap-3"><Skeleton className="h-6 w-20" /><Skeleton className="h-6 w-20" /></div>
      <SkTabs n={6} />
      <div className="mb-6 flex items-start gap-6"><Skeleton className="h-36 w-28 rounded" /></div>
      <SkSection fields={9} />
      <SkSection fields={6} />
    </SkPage>
  );
}
