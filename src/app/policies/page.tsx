import type { Metadata } from "next";
import { salon } from "@/config/salon";
import { getInfo, getPolicyData } from "@/lib/content-pages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Policies | Jia's Nailroom",
  description: `Deposit, cancellation and refund policy for ${salon.name}, ${salon.address.city}.`,
};

export default async function PoliciesPage() {
  const info = await getInfo();
  const p = await getPolicyData();

  return (
    <section className="mx-auto max-w-3xl px-5 pb-24 pt-32">
      <p className="eyebrow mb-4 text-mauve">The fine print</p>
      <h1 className="font-serif text-[clamp(2.5rem,7vw,5rem)] font-light text-plum">
        Our <em className="text-petal">policies</em>
      </h1>
      <div className="gold-line mt-6 w-48" />

      <div className="mt-10 space-y-10 text-plum/80">
        <div>
          <h2 className="font-serif text-3xl text-plum">Deposits</h2>
          <p className="mt-3">Online bookings need a deposit of {p.depositPercent}% of the service price to hold your slot. The deposit counts towards your total.</p>
        </div>
        <div>
          <h2 className="font-serif text-3xl text-plum">Cancellations and refunds</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>If you cancel your online booking yourself, {p.clientPercent}% of your deposit is refunded.</li>
            <li>If the salon cancels, {p.ownerPercent}% of your deposit is refunded.</li>
          </ul>
          {p.policy && <p className="mt-4 whitespace-pre-line">{p.policy}</p>}
        </div>
        <div>
          <h2 className="font-serif text-3xl text-plum">Questions</h2>
          <p className="mt-3">Message us on WhatsApp or call {info.phoneDisplay}.</p>
        </div>
      </div>
    </section>
  );
}
