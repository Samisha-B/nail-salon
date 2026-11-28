"use client";

import { useEffect, useRef, useState } from "react";
import { inr } from "@/lib/format";

type Svc = { id: number; name: string; description: string | null; pricePaise: number; durationMin: number };
type Group = { id: number; name: string; items: Svc[] };
type AddOn = { id: number; name: string; pricePaise: number; durationMin: number };
type Slot = { startAt: string; label: string };
type Quote = { totalPaise: number; depositPaise: number; serviceMin: number; bufferMin: number };
type Hold = { bookingId: string; startAt: string; holdExpiresAt: string; quote: Quote };
type Props = { groups: Group[]; addOns: AddOn[]; siteKey: string; minDate: string; maxDate: string; whatsappHref: string };

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id: string) => void;
    };
  }
}

const input = "mt-1 w-full rounded-lg border border-mauve/60 bg-white px-3 py-2 text-sm";
const primary = "rounded-full bg-plum px-8 py-3 text-xs uppercase tracking-[0.25em] text-ivoria transition hover:bg-petal hover:text-plum disabled:cursor-not-allowed disabled:opacity-40";
const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

export default function BookingFlow({ groups, addOns, siteKey, minDate, maxDate, whatsappHref }: Props) {
  const [svcIds, setSvcIds] = useState<number[]>([]);
  const [addIds, setAddIds] = useState<number[]>([]);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState("");
  const [startAt, setStartAt] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [token, setToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [hold, setHold] = useState<Hold | null>(null);
  const [now, setNow] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  const allServices = groups.flatMap((g) => g.items);
  const estTotal =
    svcIds.reduce((s, id) => s + (allServices.find((x) => x.id === id)?.pricePaise ?? 0), 0) +
    addIds.reduce((s, id) => s + (addOns.find((x) => x.id === id)?.pricePaise ?? 0), 0);

  useEffect(() => {
    if (svcIds.length === 0 || !date) {
      setSlots([]);
      setQuote(null);
      setStartAt("");
      setSlotError("");
      return;
    }
    const ctrl = new AbortController();
    setLoadingSlots(true);
    setSlotError("");
    const qs = new URLSearchParams({ date, services: svcIds.join(","), addons: addIds.join(",") });
    fetch(`/api/availability?${qs.toString()}`, { signal: ctrl.signal })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Could not load times");
        return j as { slots: Slot[]; quote: Quote };
      })
      .then((j) => {
        setSlots(j.slots);
        setQuote(j.quote);
        setStartAt((cur) => (j.slots.some((s) => s.startAt === cur) ? cur : ""));
      })
      .catch((e: unknown) => {
        if ((e as Error).name === "AbortError") return;
        setSlots([]);
        setQuote(null);
        setSlotError((e as Error).message);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoadingSlots(false);
      });
    return () => ctrl.abort();
  }, [svcIds, addIds, date, refresh]);

  useEffect(() => {
    if (!siteKey || !boxRef.current) return;
    let cancelled = false;
    const mount = () => {
      if (cancelled || !boxRef.current || !window.turnstile || widgetId.current) return;
      widgetId.current = window.turnstile.render(boxRef.current, {
        sitekey: siteKey,
        callback: (t: string) => setToken(t),
        "expired-callback": () => setToken(""),
        "error-callback": () => setToken(""),
      });
    };
    let script: HTMLScriptElement | null = null;
    if (window.turnstile) {
      mount();
    } else {
      script = document.querySelector<HTMLScriptElement>("script[data-turnstile]");
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.turnstile = "1";
        document.head.appendChild(script);
      }
      script.addEventListener("load", mount);
    }
    return () => {
      cancelled = true;
      script?.removeEventListener("load", mount);
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [siteKey]);

  useEffect(() => {
    if (!hold) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hold]);

  function resetTurnstile() {
    setToken("");
    if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const r = await fetch("/api/bookings/hold", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ services: svcIds, addons: addIds, startAt, name, phone, email, notes, turnstileToken: token }),
      });
      const j = await r.json();
      if (!r.ok) {
        setFormError(j.error ?? "Could not hold this time.");
        if (r.status === 409) {
          setStartAt("");
          setRefresh((n) => n + 1);
        }
        resetTurnstile();
        return;
      }
      setHold(j as Hold);
    } catch {
      setFormError("Network problem. Please try again.");
      resetTurnstile();
    } finally {
      setSubmitting(false);
    }
  }

  function startOver() {
    setHold(null);
    setStartAt("");
    setFormError("");
    setRefresh((n) => n + 1);
    resetTurnstile();
  }

  const secondsLeft = hold ? Math.max(0, Math.floor((Date.parse(hold.holdExpiresAt) - now) / 1000)) : 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const canSubmit = svcIds.length > 0 && Boolean(startAt) && name.trim().length >= 2 && phone.trim().length >= 8 && (!siteKey || Boolean(token)) && !submitting;
  const missing =
    svcIds.length === 0 ? "choose a service"
    : !date ? "pick a date"
    : !startAt ? "choose a time"
    : name.trim().length < 2 ? "enter your name"
    : phone.trim().length < 8 ? "enter your phone number"
    : siteKey && !token ? "complete the security check"
    : "";

  return (
    <div className="space-y-14">
      {hold && (
        <div role="status" className="rounded-3xl border border-gold/50 bg-white/60 p-8">
          {secondsLeft > 0 ? (
            <>
              <p className="eyebrow text-mauve">Your time is held</p>
              <p className="mt-3 font-serif text-3xl text-plum">
                {new Date(hold.startAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "short" })}
              </p>
              <p className="mt-3 text-plum/75">Held for {mm}:{ss}. Deposit to confirm: {inr(hold.quote.depositPaise)} of {inr(hold.quote.totalPaise)}.</p>
              <p className="mt-3 text-sm text-plum/65">Online payment is not switched on yet. Message us on WhatsApp to confirm this time.</p>
              <a href={whatsappHref} target="_blank" rel="noreferrer" className={`${primary} mt-6 inline-block`}>Confirm on WhatsApp</a>
            </>
          ) : (
            <>
              <p className="font-serif text-2xl text-plum">This hold has expired.</p>
              <p className="mt-2 text-plum/70">The time has been released. You can choose it again if it is still free.</p>
            </>
          )}
          <button type="button" onClick={startOver} className="mt-6 block text-sm underline decoration-gold underline-offset-4">Choose a different time</button>
        </div>
      )}

      <div hidden={Boolean(hold)} className="space-y-14">
        <section aria-labelledby="step1">
          <h2 id="step1" className="font-serif text-3xl text-plum">1. Choose your services</h2>
          {groups.map((g) => (
            <fieldset key={g.id} className="mt-6">
              <legend className="eyebrow mb-3 text-mauve">{g.name}</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {g.items.map((s) => {
                  const on = svcIds.includes(s.id);
                  return (
                    <label key={s.id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${on ? "border-plum bg-petal/20" : "border-gold/40 bg-white/40"}`}>
                      <input type="checkbox" checked={on} onChange={() => setSvcIds((l) => toggle(l, s.id))} className="mt-1.5" />
                      <span className="flex-1">
                        <span className="block font-serif text-xl text-plum">{s.name}</span>
                        <span className="block text-xs text-plum/60">{s.durationMin} min</span>
                      </span>
                      <span className="font-serif text-lg text-plum">{inr(s.pricePaise)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
          {addOns.length > 0 && (
            <fieldset className="mt-6">
              <legend className="eyebrow mb-3 text-mauve">Add-ons</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {addOns.map((a) => {
                  const on = addIds.includes(a.id);
                  return (
                    <label key={a.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${on ? "border-plum bg-petal/20" : "border-gold/40 bg-white/40"}`}>
                      <input type="checkbox" checked={on} onChange={() => setAddIds((l) => toggle(l, a.id))} />
                      <span className="flex-1 text-plum">{a.name}</span>
                      <span className="font-serif text-lg text-plum">+{inr(a.pricePaise)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          {svcIds.length > 0 && <p className="mt-5 text-plum/75">Total: <strong>{inr(estTotal)}</strong></p>}
        </section>

        <section aria-labelledby="step2">
          <h2 id="step2" className="font-serif text-3xl text-plum">2. Pick a day and time</h2>
          {svcIds.length === 0 ? (
            <p className="mt-4 text-sm text-plum/60">Choose a service first.</p>
          ) : (
            <>
              <label className="mt-4 block max-w-xs text-xs">
                Date
                <input type="date" value={date} min={minDate} max={maxDate} onChange={(e) => setDate(e.target.value)} className={input} />
              </label>
              <div aria-live="polite" className="mt-5">
                {loadingSlots && <p className="text-sm text-plum/60">Checking times...</p>}
                {slotError && <p className="text-sm text-red-800">{slotError}</p>}
                {!loadingSlots && !slotError && date && slots.length === 0 && (
                  <p className="text-sm text-plum/70">No times are free on this day. Please try another date.</p>
                )}
                {slots.length > 0 && (
                  <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {slots.map((s) => (
                      <li key={s.startAt}>
                        <button
                          type="button"
                          aria-pressed={startAt === s.startAt}
                          onClick={() => setStartAt(s.startAt)}
                          className={`w-full rounded-full border px-3 py-2 text-sm transition ${startAt === s.startAt ? "border-plum bg-plum text-ivoria" : "border-gold/60 text-plum hover:bg-plum hover:text-ivoria"}`}
                        >
                          {s.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {quote && slots.length > 0 && (
                <p className="mt-5 text-sm text-plum/70">
                  About {quote.serviceMin} minutes. Deposit to hold your time: <strong>{inr(quote.depositPaise)}</strong> of {inr(quote.totalPaise)}.
                </p>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="step3">
          <h2 id="step3" className="font-serif text-3xl text-plum">3. Your details</h2>
          <form onSubmit={submit} className="mt-4 grid max-w-xl gap-4">
            <label className="text-xs">
              Name
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={80} className={input} />
            </label>
            <label className="text-xs">
              Phone
              <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" required maxLength={20} className={input} />
            </label>
            <label className="text-xs">
              Email (optional)
              <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" maxLength={120} className={input} />
            </label>
            <label className="text-xs">
              Notes or design ideas (optional)
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={300} className={input} />
            </label>
            {siteKey && <div ref={boxRef} />}
            <div aria-live="polite">{formError && <p className="text-sm text-red-800">{formError}</p>}</div>
            <div>
              <button type="submit" disabled={!canSubmit} className={primary}>
                {submitting ? "Holding..." : "Hold my time"}
              </button>
              {missing && !submitting && <p className="mt-3 text-xs text-plum/70">Next step: {missing}.</p>}
            </div>
            <p className="text-xs text-plum/60">Your time is held for 10 minutes. We only use your details for this booking.</p>
          </form>
        </section>
      </div>
    </div>
  );
}
