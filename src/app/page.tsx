import type { Metadata } from "next";
import Link from "next/link";
import VideoHero from "@/components/home/VideoHero";
import WorkFlythrough from "@/components/home/WorkFlythrough";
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
  const wa = waLink(info.whatsapp, `Hi ${info.name}! I'd like to book an appointment.`);
  return (
    <>
      <VideoHero whatsappHref={wa} />
      <WorkFlythrough items={items} />
      <ReelsCarousel reels={reels} />
      <section className="bg-ivoria px-5 py-28 text-center">
        <p className="eyebrow mb-4 text-mauve">Book your set</p>
        <h2 className="font-serif text-[clamp(2.2rem,6vw,4.5rem)] font-light text-plum">
          Ready for <em className="text-petal">your</em> nails?
        </h2>
        <p className="mx-auto mt-4 max-w-md text-plum/70">
          Choose your services, pick a time and reserve your slot online with a small deposit.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/book"
            className="rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95"
          >
            Book an Appointment
          </Link>
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-plum/40 px-8 py-3 text-xs uppercase tracking-[0.25em] text-plum transition hover:bg-plum hover:text-ivoria focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plum active:scale-95"
          >
            Book on WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
