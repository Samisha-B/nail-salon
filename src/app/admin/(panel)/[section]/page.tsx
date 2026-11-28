import { notFound } from "next/navigation";

const titles: Record<string, string> = {
  bookings: "Bookings",
  services: "Services",
  gallery: "Gallery",
  reels: "Reels",
  settings: "Settings",
};

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const title = titles[section];
  if (!title) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-3 font-serif text-3xl">{title}</h1>
      <p className="opacity-70">Coming in the next update.</p>
    </div>
  );
}
