import { SkFilterBar, SkPage, SkPageHeader, SkTable } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={2} />
      <SkFilterBar selects={3} search={false} />
      <SkTable cols={6} rows={10} />
    </SkPage>
  );
}
