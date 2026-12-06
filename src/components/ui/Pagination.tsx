import Link from "next/link";

export function Pagination({ page, pages, total, params, basePath }: {
  page: number; pages: number; total: number; params: Record<string, string | undefined>; basePath: string;
}) {
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") sp.set(k, v);
    if (p > 1) sp.set("page", String(p));
    const s = sp.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  return (
    <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
      <p className="text-muted-foreground">{total.toLocaleString()} record{total === 1 ? "" : "s"} · Page {page} of {Math.max(pages, 1)}</p>
      <div className="flex gap-2">
        {page > 1 ? <Link className="btn-secondary" href={href(page - 1)}>Previous</Link> : <span className="btn-secondary opacity-50">Previous</span>}
        {page < pages ? <Link className="btn-secondary" href={href(page + 1)}>Next</Link> : <span className="btn-secondary opacity-50">Next</span>}
      </div>
    </div>
  );
}
