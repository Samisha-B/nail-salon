// Sends an owner alert by Telegram and/or email. Never throws: a failed alert must never break a booking.
// Both channels are free: Telegram Bot API, and Resend's free plan.
export type AlertConfig = {
  telegramToken?: string;
  telegramChatId?: string;
  resendKey?: string;
  ownerEmail?: string;
  fromEmail?: string;
};

export type ChannelResult = "sent" | "skipped" | "failed";
export type SendResult = { telegram: ChannelResult; email: ChannelResult };

export async function sendAlert(
  cfg: AlertConfig,
  msg: { subject: string; text: string },
  f: typeof fetch = fetch,
): Promise<SendResult> {
  const telegram = async (): Promise<ChannelResult> => {
    if (!cfg.telegramToken || !cfg.telegramChatId) return "skipped";
    try {
      const r = await f(`https://api.telegram.org/bot${cfg.telegramToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: cfg.telegramChatId, text: `${msg.subject}\n\n${msg.text}`, disable_web_page_preview: true }),
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) console.error("telegram alert failed, status", r.status);
      return r.ok ? "sent" : "failed";
    } catch {
      console.error("telegram alert failed (network)");
      return "failed";
    }
  };

  const email = async (): Promise<ChannelResult> => {
    if (!cfg.resendKey || !cfg.ownerEmail) return "skipped";
    try {
      const r = await f("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${cfg.resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: cfg.fromEmail || "Jia's Nailroom <onboarding@resend.dev>",
          to: [cfg.ownerEmail],
          subject: msg.subject,
          text: msg.text,
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) console.error("email alert failed, status", r.status);
      return r.ok ? "sent" : "failed";
    } catch {
      console.error("email alert failed (network)");
      return "failed";
    }
  };

  const [t, e] = await Promise.all([telegram(), email()]);
  return { telegram: t, email: e };
}
