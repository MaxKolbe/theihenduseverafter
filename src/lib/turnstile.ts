import { loadScript } from "@/lib/loadScript";

/**
 * The site's public Turnstile site key. It's public by design (it ships in every page),
 * so it's safe in source. Used only when the build provides no VITE_TURNSTILE_SITE_KEY.
 * Never put the SECRET key here or in any VITE_ variable.
 */
const FALLBACK_SITE_KEY = "0x4AAAAAAGuSzbN1E1VYe5s8";

/** Public site key: from the build environment (VITE_TURNSTILE_SITE_KEY), else the fallback above. */
export const TURNSTILE_SITE_KEY: string | undefined =
  import.meta.env.VITE_TURNSTILE_SITE_KEY || FALLBACK_SITE_KEY || undefined;

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type RenderOptions = {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
  theme?: "light" | "dark" | "auto";
  size?: "normal" | "flexible" | "compact";
};

export type TurnstileApi = {
  render(container: HTMLElement, options: RenderOptions): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Loads Cloudflare's Turnstile script once and returns its API. */
export async function loadTurnstile(): Promise<TurnstileApi> {
  await loadScript(SCRIPT_URL);
  if (!window.turnstile) throw new Error("Turnstile failed to initialise");
  return window.turnstile;
}
