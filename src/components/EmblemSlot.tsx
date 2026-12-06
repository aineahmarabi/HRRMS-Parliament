import fs from "node:fs";
import path from "node:path";
import { Landmark } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Loads /public/branding/emblem.svg (or .png) if the client has dropped in the official asset;
 * otherwise renders a neutral placeholder. We deliberately do NOT draw the Coat of Arms.
 */
function findEmblem(): string | null {
  for (const f of ["emblem.svg", "emblem.png"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", "branding", f))) return `/branding/${f}`;
  }
  return null;
}

export function EmblemSlot({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  const src = findEmblem();
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="Official emblem" className={cn("h-12 w-auto object-contain", className)} />;
  }
  return (
    <div
      role="img"
      aria-label="Emblem placeholder: official emblem to be supplied"
      className={cn(
        "flex h-12 w-12 items-center justify-center rounded-full border border-dashed",
        tone === "dark" ? "border-gold text-gold" : "border-primary/50 text-primary",
        className,
      )}
    >
      <Landmark className="h-6 w-6" aria-hidden />
    </div>
  );
}
