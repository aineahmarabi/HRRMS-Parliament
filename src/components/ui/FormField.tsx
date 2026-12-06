export function FormField({
  id, label, error, children, hint,
}: { id: string; label: string; error?: string[]; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs font-medium text-danger">{error[0]}</p>}
    </div>
  );
}

export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div role="alert" className="rounded border border-danger/40 bg-accent-soft px-3 py-2 text-sm text-danger">{message}</div>
  );
}
