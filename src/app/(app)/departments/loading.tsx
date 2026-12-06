import { SkPage, SkPageHeader, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={2} actions={1} />
      <SkTable cols={6} rows={8} pager={false} />
    </SkPage>
  );
}
