"use client";

import { useState } from "react";
import Modal from "@/components/admin/Modal";

// A button that opens a dialog. The dialog content can be server-rendered; forms inside close the dialog after saving.
export default function DialogButton({
  label,
  title,
  children,
  className = "btn btn-secondary btn-sm",
  wide = false,
}: {
  label: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className?: string;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={title} wide={wide}>
        {children}
      </Modal>
    </>
  );
}
