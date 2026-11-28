import {
  pgTable, serial, text, integer, boolean, timestamp, jsonb, uuid, time, date, uniqueIndex, index,
} from "drizzle-orm/pg-core";

const ts = (n: string) => timestamp(n, { withTimezone: true });
const created = () => ts("created_at").notNull().defaultNow();

export const serviceCategories = pgTable("service_categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  categoryId: integer("category_id").notNull().references(() => serviceCategories.id),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  durationMin: integer("duration_min").notNull(),
  bufferMin: integer("buffer_min").notNull().default(10),
  pricePaise: integer("price_paise").notNull(),
  depositType: text("deposit_type").notNull().default("percent"),
  depositValue: integer("deposit_value").notNull().default(30),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: created(),
});

export const addOns = pgTable("add_ons", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  durationMin: integer("duration_min").notNull().default(0),
  pricePaise: integer("price_paise").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  createdAt: created(),
}, (t) => [index("customers_phone_idx").on(t.phone)]);

export const bookings = pgTable("bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  startAt: ts("start_at").notNull(),
  endAt: ts("end_at").notNull(),
  status: text("status").notNull().default("held"),
  holdExpiresAt: ts("hold_expires_at"),
  totalPaise: integer("total_paise").notNull(),
  depositPaise: integer("deposit_paise").notNull(),
  source: text("source").notNull().default("web"),
  notes: text("notes"),
  manageToken: text("manage_token").unique(),
  cancelledAt: ts("cancelled_at"),
  cancelledBy: text("cancelled_by"),
  cancelReason: text("cancel_reason"),
  createdAt: created(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [index("bookings_start_idx").on(t.startAt)]);

export const bookingItems = pgTable("booking_items", {
  id: serial("id").primaryKey(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
  serviceId: integer("service_id").references(() => services.id),
  addOnId: integer("add_on_id").references(() => addOns.id),
  nameSnapshot: text("name_snapshot").notNull(),
  pricePaise: integer("price_paise").notNull(),
  durationMin: integer("duration_min").notNull(),
});

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id").notNull().references(() => bookings.id),
  razorpayOrderId: text("razorpay_order_id").notNull().unique(),
  razorpayPaymentId: text("razorpay_payment_id").unique(),
  amountPaise: integer("amount_paise").notNull(),
  status: text("status").notNull().default("created"),
  refundedPaise: integer("refunded_paise").notNull().default(0),
  razorpayRefundId: text("razorpay_refund_id").unique(),
  refundStatus: text("refund_status"),
  lastEventId: text("last_event_id"),
  createdAt: created(),
});

export const webhookEvents = pgTable("webhook_events", {
  eventId: text("event_id").primaryKey(),
  type: text("type").notNull(),
  receivedAt: created(),
});

export const businessHours = pgTable("business_hours", {
  id: serial("id").primaryKey(),
  weekday: integer("weekday").notNull(),
  openTime: time("open_time"),
  closeTime: time("close_time"),
  closed: boolean("closed").notNull().default(false),
}, (t) => [uniqueIndex("business_hours_weekday_uq").on(t.weekday)]);

export const blockedDates = pgTable("blocked_dates", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  startTime: time("start_time"),
  endTime: time("end_time"),
  reason: text("reason"),
});

export const galleryItems = pgTable("gallery_items", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  alt: text("alt").notNull(),
  categoryId: integer("category_id").references(() => serviceCategories.id),
  inHero: boolean("in_hero").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

export const reels = pgTable("reels", {
  id: serial("id").primaryKey(),
  videoUrl: text("video_url"),
  externalLink: text("external_link"),
  posterUrl: text("poster_url"),
  caption: text("caption"),
  clientHandle: text("client_handle"),
  consent: boolean("consent").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: created(),
});

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  author: text("author").notNull(),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  source: text("source").default("google"),
  approved: boolean("approved").notNull().default(false),
  createdAt: created(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

export const seoPages = pgTable("seo_pages", {
  path: text("path").primaryKey(),
  title: text("title"),
  description: text("description"),
  ogImageUrl: text("og_image_url"),
});

export const adminUsers = pgTable("admin_users", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  role: text("role").notNull().default("owner"),
  createdAt: created(),
});

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  adminId: uuid("admin_id"),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  diff: jsonb("diff"),
  createdAt: created(),
});
