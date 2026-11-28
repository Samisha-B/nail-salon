// Replace with real portfolio data (later served from the database / admin gallery).
// Save your photos as public/work/work-1.jpg ... work-8.jpg. Missing files show a gradient placeholder.
export type WorkItem = { id: number; src: string; label: string; category: string };

export const workItems: WorkItem[] = [
  { id: 1, src: "/work/work-1.jpg", label: "Tortoiseshell & gems", category: "Nail art" },
  { id: 2, src: "/work/work-2.jpg", label: "3D florals", category: "Nail art" },
  { id: 3, src: "/work/work-3.jpg", label: "Selected work", category: "Portfolio" },
  { id: 4, src: "/work/work-4.jpg", label: "Selected work", category: "Portfolio" },
  { id: 5, src: "/work/work-5.jpg", label: "Selected work", category: "Portfolio" },
  { id: 6, src: "/work/work-6.jpg", label: "Selected work", category: "Portfolio" },
  { id: 7, src: "/work/work-7.jpg", label: "Selected work", category: "Portfolio" },
  { id: 8, src: "/work/work-8.jpg", label: "Selected work", category: "Portfolio" },
];
