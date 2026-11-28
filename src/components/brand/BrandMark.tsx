// Compact version of the Jia's Nailroom logo: a stylised J whose stem opens into a half flower of petals, with a fine gold line.
// tone="dark" is for dark backgrounds (the J is ivoria), tone="light" is for ivoria backgrounds (the J is Velvet Plum).
const PETALS = [-64, -32, 0, 32, 64];

export default function BrandMark({ tone = "light", className = "h-8 w-8", title }: { tone?: "light" | "dark"; className?: string; title?: string }) {
  const stem = tone === "dark" ? "#FFFCF4" : "#4A355B";
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {PETALS.map((a) => (
        <ellipse key={a} cx="35" cy="22" rx="8" ry="3.4" transform={`rotate(${a} 27 22)`} fill="#BFA2DC" stroke="#C8A96A" strokeWidth="0.5" />
      ))}
      <path d="M22 5V29C22 37.5 17.5 42.5 11.5 42.5C8 42.5 5.5 40.5 5.5 37.5" stroke={stem} strokeWidth="5.5" strokeLinecap="round" />
      <path d="M25.6 8V29C25.6 38 20 44.5 11.5 45.5" stroke="#C8A96A" strokeWidth="0.7" strokeLinecap="round" />
      <circle cx="27" cy="22" r="2.6" fill="#FFFCF4" stroke="#C8A96A" strokeWidth="0.7" />
    </svg>
  );
}
