"use client";

import { useState } from "react";

/** Two-step delete: the first click asks, the second confirms. Works without a modal so it is keyboard and screen-reader friendly. */
export function DeleteDocument({ action, name }: { action: () => Promise<void>; name: string }) {
  const [ask, setAsk] = useState(false);
  if (!ask) return <button type="button" onClick={() => setAsk(true)} className="text-xs text-accent underline" aria-label={`Delete ${name}`}>Delete</button>;
  return (
    <form action={action} className="flex items-center justify-end gap-2" role="alert">
      <span className="text-xs text-muted-foreground">Delete permanently?</span>
      <button className="text-xs font-medium text-accent underline">Yes, delete</button>
      <button type="button" onClick={() => setAsk(false)} className="text-xs text-muted-foreground underline">Cancel</button>
    </form>
  );
}
