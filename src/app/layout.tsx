import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ChromeGate from "@/components/layout/ChromeGate";
import { salon } from "@/config/salon";
import { getInfo } from "@/lib/content-pages";
import { waLink } from "@/lib/format";
import type { SiteInfo } from "@/lib/content";

export const dynamic = "force-dynamic";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: `${salon.name} | ${salon.tagline} in ${salon.address.city}`,
  description: `${salon.name} - luxury nail art and nail care in ${salon.address.city}. Est. ${salon.established}.`,
};

async function loadInfo(): Promise<SiteInfo | null> {
  try {
    return await getInfo();
  } catch {
    return null;
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const info = await loadInfo();
  const wa = waLink(info?.whatsapp ?? salon.whatsappNumber, salon.whatsappMessage);
  return (
    <html lang="en-IN" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <ChromeGate header={<Header whatsappHref={wa} />} footer={<Footer info={info} whatsappHref={wa} />}>
          {children}
        </ChromeGate>
      </body>
    </html>
  );
}
