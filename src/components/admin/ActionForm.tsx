"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { ModalCloseContext } from "@/components/admin/Modal";

const PendingContext = createContext(false);

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
  className?: string;
  successText?: string;
  resetOnSuccess?: boolean;
  onSuccess?: () => void;
};

// Wraps a server action form: shows a saving state, a success or error message, and optionally clears the form
// (the form is remounted, so upload fields and other child state are cleared too). Inside a Modal it closes the dialog after saving.
export default function ActionForm({ action, children, className, successText = "Saved.", resetOnSuccess = false, onSuccess }: Props) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [nonce, setNonce] = useState(0);
  const [pending, start] = useTransition();
  const closeDialog = useContext(ModalCloseContext);

  return (
    <PendingContext.Provider value={pending}>
      <form
        key={nonce}
        className={className}
        action={(fd) => {
          setMsg(null);
          start(async () => {
            try {
              await action(fd);
              setMsg({ ok: true, text: successText });
              if (resetOnSuccess) setNonce((n) => n + 1);
              onSuccess?.();
              closeDialog?.();
            } catch (e) {
              const digest = (e as { digest?: unknown }).digest;
              if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
              setMsg({ ok: false, text: "Could not save. Please check the fields and try again." });
            }
          });
        }}
      >
        {children}
        <div aria-live="polite" role="status" className="sm:col-span-full">
          {msg && (
            <p className={`rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-green-50 text-green-900" : "bg-red-50 text-red-900"}`}>{msg.text}</p>
          )}
        </div>
      </form>
    </PendingContext.Provider>
  );
}

// Submit button with a pending state. Pass `confirmText` for destructive actions to ask first.
export function SubmitButton({ children, pendingText = "Saving...", confirmText, className }: { children: React.ReactNode; pendingText?: string; confirmText?: string; className?: string }) {
  const pending = useContext(PendingContext);
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      onClick={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
      className={className ?? "btn btn-primary btn-sm"}
    >
      {pending ? pendingText : children}
    </button>
  );
}
