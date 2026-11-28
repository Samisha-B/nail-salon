import type { Metadata } from "next";
import ScrollHero from "@/components/home/ScrollHero";
import ReelsCarousel from "@/components/home/ReelsCarousel";
import { getHomeData, getSeo } from "@/lib/content";
import { waLink } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo("/");
  if (!seo) return {};
  return { title: seo.title || undefined, description: seo.description || undefined };
}

export default async function Home() {
  const { items, reels, info } = await getHomeData();
  return (
    <>
      <ScrollHero items={items} />
      <ReelsCarousel reels={reels} />
      <section className="bg-ivoria px-5 py-28 text-center">
        <p className="eyebrow mb-4 text-mauve">Book your set</p>
        <h2 className="font-serif text-[clamp(2.2rem,6vw,4.5rem)] font-light text-plum">
          Ready for <em className="text-petal">your</em> nails?
        </h2>
        <p className="mx-auto mt-4 max-w-md text-plum/70">
          Message {info.name} on WhatsApp to book. Online booking with deposit is coming soon.
        </p>
        <a
          href={waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`)}
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-block rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum"
        >
          Book on WhatsApp
        </a>
      </section>
    </>
  );
}
