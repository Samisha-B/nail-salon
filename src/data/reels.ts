// Placeholder reels. Add real files to public/reels/ and set `src` (mp4) and optional `poster`.
export type Reel = { id: number; name: string; handle: string; caption: string; src?: string; poster?: string };

export const reels: Reel[] = Array.from({ length: 7 }, (_, i) => ({
  id: i + 1,
  name: "Client name",
  handle: "@client_handle",
  caption: "Client reel placeholder",
  // src: "/reels/reel-" + (i + 1) + ".mp4",
}));
