"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto max-w-3xl px-5 pb-32 pt-40 text-center">
      <p className="eyebrow mb-4 text-mauve">Something went wrong</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        A small <em className="text-petal">hiccup</em>
      </h1>
      <div className="gold-line mx-auto mt-6 w-48" />
      <p className="mx-auto mt-6 max-w-md text-plum/70">Please try again in a moment. If it keeps happening, message us on WhatsApp.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-10 rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum"
      >
        Try again
      </button>
    </section>
  );
}
