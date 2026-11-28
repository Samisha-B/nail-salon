"use client";

import { useEffect, useRef } from "react";

// Accessible dialog built on the native <dialog> element: Escape closes it, focus is trapped, and clicking
// the dark backdrop closes it. Children are only mounted while it is open, so their state resets every time.
export default function Modal({
  open,
  onClose,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto max-h-[90vh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl border border-[#C9A8B8] bg-[#FFFCF4] p-0 text-[#4A355B] shadow-2xl backdrop:bg-[#4A355B]/60 ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
      {open && (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="font-serif text-2xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C9A8B8] text-lg leading-none transition hover:bg-[#4A355B] hover:text-[#FFFCF4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#4A355B]"
            >
              &times;
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
