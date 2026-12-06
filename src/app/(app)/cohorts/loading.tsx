import { SkCards, SkPage, SkPageHeader } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={2} actions={1} />
      <SkCards n={6} />
    </SkPage>
  );
}
