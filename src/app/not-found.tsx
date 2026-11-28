import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-32 pt-40 text-center">
      <p className="eyebrow mb-4 text-mauve">Error 404</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        This page <em className="text-petal">wandered off</em>
      </h1>
      <div className="gold-line mx-auto mt-6 w-48" />
      <p className="mx-auto mt-6 max-w-md text-plum/70">We could not find what you were looking for. Try the menu or head back home.</p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/" className="rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum">Home</Link>
        <Link href="/services" className="rounded-full border border-gold/60 px-8 py-3 text-xs uppercase tracking-[0.25em] text-plum transition hover:bg-plum hover:text-ivoria">Services</Link>
      </div>
    </section>
  );
}
