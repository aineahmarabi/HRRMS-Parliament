/** Thin Kenyan-flag-colour rule: black / red / green with white separators. */
export function FlagRule() {
  return (
    <div aria-hidden className="flex h-[3px] w-full">
      <div className="flex-1 bg-flag-black" />
      <div className="w-px bg-white" />
      <div className="flex-1 bg-flag-red" />
      <div className="w-px bg-white" />
      <div className="flex-1 bg-flag-green" />
    </div>
  );
}
