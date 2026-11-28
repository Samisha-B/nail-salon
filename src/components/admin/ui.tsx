import type { ReactNode } from "react";

// Small building blocks shared by the admin pages so every page has the same structure and look.

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-mauve/40 pb-6">
      <div className="max-w-2xl">
        <h1 className="font-serif text-4xl font-light leading-tight">{title}</h1>
        {description && <p className="mt-2 text-sm text-plum/70">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-mauve/40 bg-white p-4 shadow-[0_1px_2px_rgba(74,53,91,0.06)]">
      <p className="eyebrow text-[0.65rem] text-plum/60">{label}</p>
      <p className="mt-2 font-serif text-3xl leading-none">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-plum/60">{hint}</p>}
    </div>
  );
}

export function Panel({ id, title, description, children }: { id?: string; title: string; description?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-mauve/40 bg-white shadow-[0_1px_2px_rgba(74,53,91,0.06)]">
      <div className="border-b border-mauve/30 px-5 py-4">
        <h2 className="font-serif text-2xl font-medium leading-tight">{title}</h2>
        {description && <p className="mt-1 text-sm text-plum/70">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

const NOTICE = {
  info: "border-petal bg-petal/15 text-plum",
  good: "border-green-300 bg-green-50 text-green-900",
  bad: "border-red-300 bg-red-50 text-red-900",
};

export function Notice({ tone = "info", children }: { tone?: keyof typeof NOTICE; children: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`mb-6 rounded-xl border p-4 text-sm ${NOTICE[tone]}`}>
      {children}
    </div>
  );
}

const BADGE = {
  petal: "bg-petal/35 text-plum",
  plum: "bg-plum text-ivoria",
  mauve: "bg-mauve/40 text-plum",
  outline: "border border-mauve text-plum/70",
  green: "bg-green-100 text-green-900",
};

export function Badge({ tone = "mauve", children }: { tone?: keyof typeof BADGE; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider ${BADGE[tone]}`}>{children}</span>;
}
