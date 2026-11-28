import { getCloudflareContext } from "@opennextjs/cloudflare";

// Reads a variable from the Cloudflare Worker environment, falling back to process.env (local dev).
export function readEnv(name: string): string | undefined {
  let fromWorker: unknown;
  try {
    fromWorker = (getCloudflareContext().env as unknown as Record<string, unknown>)[name];
  } catch {
    fromWorker = undefined;
  }
  return typeof fromWorker === "string" && fromWorker ? fromWorker : process.env[name];
}
