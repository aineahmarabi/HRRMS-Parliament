import { SkForm, SkPage, SkPageHeader, SkTabs } from "@/components/ui/Skeleton";

export default function Loading() {
  return (
    <SkPage>
      <SkPageHeader crumbs={3} />
      <SkTabs n={4} />
      <SkForm fields={6} />
    </SkPage>
  );
}
