import { SkFilterBar, SkPage, SkPageHeader, SkTabs, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} actions={1} />
      <SkFilterBar selects={6} />
      <SkTable cols={6} rows={15} />
    </SkPage>
  );
}
