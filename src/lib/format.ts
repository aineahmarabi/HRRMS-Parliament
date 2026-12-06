export const fullName = (t: { firstName: string; middleName?: string | null; lastName: string }) =>
  [t.firstName, t.middleName, t.lastName].filter(Boolean).join(" ");

export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}
export const formatLongDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
export const toInputDate = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");
export const parseDate = (s: string) => new Date(`${s}T00:00:00.000Z`);
export const todayUtc = () => parseDate(new Date().toISOString().slice(0, 10));
export const formatKes = (n: unknown) => (n == null ? "—" : `KES ${Number(n).toLocaleString("en-KE")}`);
export const monthStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
