// Sends one email through Resend's HTTP API (works on Cloudflare Workers). Never throws.
export type EmailConfig = { resendKey?: string; fromEmail?: string };
export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: { filename: string; content: string }[];
};

export const toBase64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

export async function sendEmail(
  cfg: EmailConfig,
  msg: EmailMessage,
  f: typeof fetch = fetch,
): Promise<"sent" | "skipped" | "failed"> {
  if (!cfg.resendKey) return "skipped";
  try {
    const r = await f("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: cfg.fromEmail || "Jia's Nailroom <onboarding@resend.dev>",
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
        attachments: msg.attachments,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      let detail = "";
      try {
        detail = (await r.text()).slice(0, 200);
      } catch {}
      console.error("client email failed, status", r.status, detail);
    }
    return r.ok ? "sent" : "failed";
  } catch {
    console.error("client email failed (network)");
    return "failed";
  }
}
