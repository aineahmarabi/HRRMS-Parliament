import { SkFilterBar, SkPage, SkPageHeader, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={2} actions={2} />
      <SkFilterBar selects={9} />
      <SkTable cols={8} rows={12} />
    </SkPage>
  );
}
