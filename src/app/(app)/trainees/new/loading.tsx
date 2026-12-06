import { SkForm, SkPage, SkPageHeader, SkSection } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} />
      <SkSection fields={6} />
      <SkForm fields={8} />
    </SkPage>
  );
}
