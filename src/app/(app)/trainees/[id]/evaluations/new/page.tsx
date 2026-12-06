import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/Breadcrumbs";
import { EvaluationForm } from "@/components/trainee/EvaluationForm";
import { requireUser } from "@/lib/auth";
import { getScopedTrainee } from "@/lib/trainee-queries";
import { fullName } from "@/lib/format";

export const metadata = { title: "New evaluation" };

export default async function NewEvaluation({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const t = await getScopedTrainee(user, id);
  const { p: pid } = await searchParams;
  const p = t.placements.find((x) => x.id === pid);
  if (!p || t.archivedAt) notFound();
  return (
    <>
      <PageHeader title="New evaluation" description={`${fullName(t)} · ${p.refNo} · ${p.department.name}`}
        crumbs={[{ label: "Dashboard", href: "/" }, { label: "Trainee Register", href: "/trainees" }, { label: fullName(t), href: `/trainees/${t.id}` }, { label: "New evaluation" }]} />
      <EvaluationForm placementId={p.id} cancelHref={`/trainees/${t.id}?tab=evaluations`} />
    </>
  );
}
