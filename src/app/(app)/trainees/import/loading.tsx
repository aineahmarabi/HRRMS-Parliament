import { SkPage, SkPageHeader, SkPanel, SkForm } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} />
      <SkPanel rows={3} className="mb-5" />
      <SkForm fields={2} />
    </SkPage>
  );
}
