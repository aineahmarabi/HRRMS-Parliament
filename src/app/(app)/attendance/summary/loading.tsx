import { SkFilterBar, SkMetrics, SkPage, SkPageHeader, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} />
      <SkFilterBar selects={3} search={false} />
      <SkMetrics n={4} />
      <SkTable cols={6} rows={8} pager={false} />
    </SkPage>
  );
}
