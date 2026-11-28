import { and, asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { addOns, businessHours, galleryItems, reels, seoPages, serviceCategories, services } from "@/db/schema";
import { salon } from "@/config/salon";
import { cleanLink, digits, fmtTime, igHandle } from "@/lib/format";
import type { WorkItem } from "@/data/work";
import type { Reel } from "@/data/reels";

type Db = ReturnType<typeof getDb>["db"];

async function withDb<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const { db, close } = getDb();
  try {
    return await fn(db);
  } finally {
    await close();
  }
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const str = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v.trim() : d);

async function heroItems(db: Db): Promise<WorkItem[]> {
  const rows = await db
    .select({ id: galleryItems.id, url: galleryItems.url, alt: galleryItems.alt, category: serviceCategories.name })
    .from(galleryItems)
    .leftJoin(serviceCategories, eq(galleryItems.categoryId, serviceCategories.id))
    .where(and(eq(galleryItems.active, true), eq(galleryItems.inHero, true)))
    .orderBy(asc(galleryItems.sortOrder), desc(galleryItems.id))
    .limit(8);
  return rows.map((r) => ({ id: r.id, src: r.url, label: r.alt, category: r.category ?? "Portfolio" }));
}

async function reelList(db: Db): Promise<Reel[]> {
  const rows = await db
    .select()
    .from(reels)
    .where(and(eq(reels.active, true), eq(reels.consent, true)))
    .orderBy(asc(reels.sortOrder), desc(reels.id));
  return rows.map((r) => {
    const h = r.clientHandle ? igHandle(r.clientHandle) : "";
    return {
      id: r.id,
      name: "",
      handle: h ? `@${h}` : "",
      caption: r.caption ?? "",
      src: r.videoUrl ?? undefined,
      poster: r.posterUrl ?? undefined,
      href: r.externalLink ? cleanLink(r.externalLink) : undefined,
    };
  });
}

async function serviceMenu(db: Db) {
  const cats = await db
    .select()
    .from(serviceCategories)
    .where(eq(serviceCategories.active, true))
    .orderBy(asc(serviceCategories.sortOrder), asc(serviceCategories.name));
  const svcs = await db
    .select()
    .from(services)
    .where(eq(services.active, true))
    .orderBy(asc(services.sortOrder), asc(services.name));
  const adds = await db
    .select()
    .from(addOns)
    .where(eq(addOns.active, true))
    .orderBy(asc(addOns.sortOrder), asc(addOns.name));
  const groups = cats
    .map((cat) => ({ cat, items: svcs.filter((s) => s.categoryId === cat.id) }))
    .filter((g) => g.items.length > 0);
  return { groups, addOns: adds };
}

async function siteInfo(db: Db) {
  const s = await getAllSettings(db);
  const c = (s.contact && typeof s.contact === "object" ? s.contact : {}) as Record<string, unknown>;
  const refund = (s.refund_rules && typeof s.refund_rules === "object" ? s.refund_rules : {}) as Record<string, unknown>;

  const phoneDisplay = str(c.phone, salon.phoneDisplay);
  const pd = digits(phoneDisplay);
  const phoneTel = phoneDisplay.startsWith("+") ? `+${pd}` : pd.length === 10 ? `+91${pd}` : `+${pd}`;
  const wd = digits(str(c.whatsapp, salon.whatsappNumber));
  const whatsapp = wd.length === 10 ? `91${wd}` : wd;
  const handle = igHandle(str(c.instagram, salon.instagram.handle));
  const addressLine = str(c.addressLine, salon.address.line);
  const city = str(c.city, salon.address.city);

  const rows = await db.select().from(businessHours).orderBy(asc(businessHours.weekday));
  const hours = [1, 2, 3, 4, 5, 6, 0].flatMap((d) => {
    const r = rows.find((x) => x.weekday === d);
    if (!r) return [];
    const closed = r.closed || !r.openTime || !r.closeTime;
    return [{ day: DAYS[d], text: closed ? "Closed" : `${fmtTime(r.openTime)} to ${fmtTime(r.closeTime)}` }];
  });

  return {
    name: salon.name,
    phoneDisplay,
    phoneTel,
    whatsapp,
    email: str(c.email, ""),
    instagramHandle: handle,
    instagramUrl: `https://www.instagram.com/${handle}/`,
    addressLine,
    city,
    region: salon.address.region,
    country: salon.address.country,
    mapsUrl: str(c.mapUrl, `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${addressLine} ${city}`)}`),
    hours,
    policy: typeof s.cancellation_policy === "string" ? s.cancellation_policy : "",
    clientRefundPercent: typeof refund.clientPercent === "number" ? refund.clientPercent : 50,
    bulkOrders: salon.bulkOrders,
  };
}

export type SiteInfo = Awaited<ReturnType<typeof siteInfo>>;

export const getHomeData = () =>
  withDb(async (db) => ({ items: await heroItems(db), reels: await reelList(db), info: await siteInfo(db) }));

export const getServicesData = () =>
  withDb(async (db) => ({ menu: await serviceMenu(db), info: await siteInfo(db) }));

export const getContactData = () => withDb((db) => siteInfo(db));

export const getSeo = (path: string) =>
  withDb(async (db) => {
    const rows = await db.select().from(seoPages).where(eq(seoPages.path, path)).limit(1);
    return rows[0] ?? null;
  });
