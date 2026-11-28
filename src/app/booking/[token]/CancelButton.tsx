"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { token: string; refundText: string };

const primary = "rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum disabled:cursor-not-allowed disabled:opacity-40";

export default function CancelButton({ token, refundText }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "confirm" | "working">("idle");
  const [error, setError] = useState("");

  async function cancel() {
    setStep("working");
    setError("");
    try {
      const r = await fetch("/api/bookings/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const j = (await r.json()) as { error?: string };
      if (!r.ok) {
        setError(j.error ?? "Could not cancel.");
        setStep("confirm");
        return;
      }
      router.refresh();
    } catch {
      setError("Network problem. Please try again.");
      setStep("confirm");
    }
  }

  if (step === "idle") {
    return (
      <button type="button" onClick={() => setStep("confirm")} className="text-sm underline decoration-gold underline-offset-4">
        Cancel this booking
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-gold/50 bg-white/60 p-5">
      <p className="font-serif text-xl text-plum">Cancel this booking?</p>
      <p className="mt-2 text-sm text-plum/75">{refundText}</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" onClick={cancel} disabled={step === "working"} className={primary}>
          {step === "working" ? "Cancelling..." : "Yes, cancel"}
        </button>
        <button type="button" onClick={() => setStep("idle")} disabled={step === "working"} className="text-sm underline decoration-gold underline-offset-4">
          Keep my booking
        </button>
      </div>
      {error && <p className="mt-3 text-sm text-red-800">{error}</p>}
    </div>
  );
}
