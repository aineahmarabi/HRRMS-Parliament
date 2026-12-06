import { SkForm, SkPage, SkPageHeader } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} />
      <SkForm fields={8} />
    </SkPage>
  );
}
