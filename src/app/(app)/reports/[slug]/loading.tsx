import { SkFilterBar, SkPage, SkPageHeader, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} actions={1} />
      <SkFilterBar selects={4} search={false} />
      <SkTable cols={7} rows={12} />
    </SkPage>
  );
}
