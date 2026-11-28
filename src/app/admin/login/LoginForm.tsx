"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(login, initialError ? { error: initialError } : undefined);
  const field =
    "w-full rounded-lg border border-[#C9A8B8] bg-white px-4 py-3 text-[#4A355B] outline-none focus:border-[#4A355B]";
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm">
        Email
        <input name="email" type="email" autoComplete="email" required className={field} />
      </label>
      <label className="block text-sm">
        Password
        <input name="password" type="password" autoComplete="current-password" required className={field} />
      </label>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button
        disabled={pending}
        className="w-full rounded-full bg-[#4A355B] px-6 py-3 text-sm font-medium uppercase tracking-widest text-[#FFFCF4] disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
