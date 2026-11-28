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
      {/* Thin gold seam between the two dark scenes, then a long soft fade from plum into the ivory sections. */}
      <div aria-hidden="true" className="gold-line bg-plum" />
      <WorkFlythrough items={items} />
      <div aria-hidden="true" className="h-32 bg-gradient-to-b from-plum via-plum-soft/70 to-ivoria" />
      <div style={{ background: "radial-gradient(ellipse 70% 50% at 50% 35%, rgba(191,162,220,0.18), transparent 70%)" }}>
        <ReelsCarousel reels={reels} />
      </div>
      <div aria-hidden="true" className="gold-line" />
      <section className="bg-ivoria px-5 py-28 text-center">
        <p className="eyebrow mb-4 text-plum/70">Book your set</p>
        <h2 className="section-title text-plum">
          Ready for <em className="text-orchid">your</em> nails?
        </h2>
        <p className="mx-auto mt-5 max-w-md text-plum/75">
          Choose your services, pick a time and reserve your slot online with a small deposit.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/book" className="btn btn-primary btn-lg">
            Book an Appointment
          </Link>
          <a href={wa} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg">
            Book on WhatsApp
          </a>
        </div>
      </section>
    </>
  );
}
