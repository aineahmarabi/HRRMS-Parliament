/** Kenyan identity mark: three short black / red / green segments. Used sparingly. */
export function MicroStripe({ className = "w-10" }: { className?: string }) {
  return (
    <span aria-hidden className={`flex h-[3px] overflow-hidden rounded-full ${className}`}>
      <span className="flex-1 bg-flag-black" /><span className="w-px bg-white" /><span className="flex-1 bg-flag-red" /><span className="w-px bg-white" /><span className="flex-1 bg-flag-green" />
    </span>
  );
}
