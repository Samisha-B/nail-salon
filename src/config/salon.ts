// Central business configuration. Fallback defaults; live values come from the admin dashboard.
export const salon = {
  name: "Jia's Nailroom",
  tagline: "Luxury nail care",
  established: 2024,
  phoneDisplay: "+91 99880 88324",
  phoneTel: "+919988088324",
  whatsappNumber: "919988088324",
  whatsappMessage: "Hi Jia's Nailroom! I'd like to book an appointment.",
  instagram: { handle: "jias_nailroom", url: "https://www.instagram.com/jias_nailroom/" },
  address: { line: "Basant Avenue", city: "Amritsar", region: "Punjab", country: "India" },
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Basant+Avenue+Amritsar",
  hours: [{ days: "Monday - Sunday", time: "To be confirmed" }],
  bulkOrders: true,
  currency: "INR",
  timezone: "Asia/Kolkata",
} as const;

export const whatsappLink = (message: string = salon.whatsappMessage) =>
  `https://wa.me/${salon.whatsappNumber}?text=${encodeURIComponent(message)}`;

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;
