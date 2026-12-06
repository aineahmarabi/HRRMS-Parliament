import { EmblemSlot } from "@/components/EmblemSlot";
import { FlagRule } from "@/components/layout/FlagRule";

export function OfficialDoc({ title, refNo, date, children, signatories }: {
  title: string; refNo: string; date: string; children: React.ReactNode; signatories: string[];
}) {
  return (
    <article className="mx-auto max-w-3xl bg-white p-12 text-black shadow print:max-w-none print:p-0 print:shadow-none" style={{ minHeight: "27cm" }}>
      <header className="flex flex-col items-center text-center">
        <EmblemSlot tone="light" className="h-24 w-24 [&_svg]:h-12 [&_svg]:w-12" />
        <p className="mt-3 font-serif text-2xl font-bold tracking-widest">PARLIAMENT OF KENYA</p>
        <p className="font-serif text-sm tracking-wide">Parliamentary Service Commission</p>
        <div className="mt-3 w-full"><FlagRule /></div>
      </header>
      <div className="mt-8 flex justify-between text-sm"><p>Ref: <strong>{refNo}</strong></p><p>{date}</p></div>
      <h1 className="my-8 text-center font-serif text-2xl font-bold uppercase tracking-wide underline underline-offset-8">{title}</h1>
      <div className="space-y-4 text-justify font-serif text-[15px] leading-8">{children}</div>
      <div className="mt-24 grid grid-cols-2 gap-12">
        {signatories.map((s) => (
          <div key={s} className="text-center font-serif text-sm"><div className="mb-1 border-b border-black pt-10" /><p className="font-semibold">{s}</p><p>Parliament of Kenya</p><p className="mt-2 text-xs">Date: ____________________</p></div>
        ))}
      </div>
      <footer className="mt-16 border-t border-gold pt-2 text-center text-[10px] text-neutral-600">Parliament of Kenya · Parliamentary Service Commission · This document is system-generated and valid only with an authorised signature.</footer>
    </article>
  );
}
