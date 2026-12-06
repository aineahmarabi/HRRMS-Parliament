import { SkMetrics, SkPage, SkPageHeader, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} actions={1} />
      <SkMetrics n={4} />
      <SkTable cols={5} rows={8} pager={false} />
    </SkPage>
  );
}
