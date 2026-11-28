// Placeholder reels, no longer used by the site (reels now come from the admin dashboard).
export type Reel = { id: number; name: string; handle: string; caption: string; src?: string; poster?: string; href?: string };

export const reels: Reel[] = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  name: "Client name",
  handle: "@client_handle",
  caption: "Client reel placeholder",
}));
