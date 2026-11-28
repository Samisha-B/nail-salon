import type { Metadata } from "next";
import { salon } from "@/config/salon";
import { getServicesData } from "@/lib/content";
import { getPolicyData } from "@/lib/content-pages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FAQ | Jia's Nailroom",
  description: `Answers about booking, deposits, cancellations, hours and location at ${salon.name}, ${salon.address.city}.`,
};

export default async function FaqPage() {
  const { menu, info } = await getServicesData();
  const policy = await getPolicyData();

  const faqs: { q: string; a: string }[] = [
    {
      q: "How do I book an appointment?",
      a: `Message us on WhatsApp at ${info.phoneDisplay} or call us. Online booking with a deposit is coming soon.`,
    },
    {
      q: "Where are you located?",
      a: `${info.name} is at ${info.addressLine}, ${info.city}, ${info.region}, ${info.country}.`,
    },
  ];
  if (info.hours.length > 0) {
    faqs.push({ q: "What are your opening hours?", a: info.hours.map((h) => `${h.day}: ${h.text}`).join(". ") + "." });
  }
  if (menu.groups.length > 0) {
    faqs.push({ q: "What services do you offer?", a: `We offer ${menu.groups.map((g) => g.cat.name).join(", ")}. See the services page for prices and durations.` });
  }
  faqs.push({
    q: "How much is the deposit?",
    a: `Online bookings need a deposit of ${policy.depositPercent}% of the service price to hold your slot. The deposit counts towards your total.`,
  });
  faqs.push({
    q: "Can I cancel and get a refund?",
    a: `If you cancel your online booking yourself, ${policy.clientPercent}% of your deposit is refunded. If the salon cancels, ${policy.ownerPercent}% of your deposit is refunded.`,
  });
  if (info.bulkOrders) {
    faqs.push({ q: "Do you take bulk orders?", a: "Yes. Message us on WhatsApp with what you need and we will get back to you." });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };

  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="eyebrow mb-4 text-mauve">Good to know</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Frequently asked <em className="text-petal">questions</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-10 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="rounded-2xl border border-gold/40 bg-white/40 px-6 py-4">
            <summary className="cursor-pointer font-serif text-xl text-plum">{f.q}</summary>
            <p className="mt-3 text-plum/75">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
