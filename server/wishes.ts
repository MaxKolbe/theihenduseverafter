/**
 * Well wishes API logic (setup.md §9.6), kept separate from the Pages Functions
 * wrapper (functions/api/wishes.ts) so it can be unit-tested with fakes.
 */
import {
  normalizeMessage,
  normalizeName,
  validateWishFields,
  type FieldErrors,
} from "../shared/wishRules.ts";

export type Wish = { id: string; name: string; message: string; created_at: string };

/** Database operations the handlers need (implemented for D1 in d1Store.ts). */
export interface WishStore {
  listRecent(limit: number): Promise<Wish[]>;
  insert(id: string, name: string, message: string): Promise<Wish>;
  /** Records an attempt if fewer than `max` exist since `since`. Returns false if over the limit. */
  consumeRateLimit(keyHash: string, now: number, since: number, max: number): Promise<boolean>;
  pruneRateLimits(before: number): Promise<void>;
}

export type TurnstileResult = { success: boolean; hostname?: string };
export type TurnstileVerifier = (token: string, remoteIp: string | null) => Promise<TurnstileResult>;

export interface PostDeps {
  store: WishStore;
  /** Undefined when TURNSTILE_SECRET_KEY isn't configured. */
  verify?: TurnstileVerifier;
  /** Key for hashing IPs (derived from the Turnstile secret). Undefined if not configured. */
  hashKey?: string;
  /** Extra Siteverify hostnames to accept (local development only). */
  extraHostnames?: readonly string[];
  now?: () => number;
  newId?: () => string;
}

export const RECENT_LIMIT = 100;
export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_KEEP_MS = 60 * 60 * 1000;
export const MAX_BODY_BYTES = 4096;
const TOKEN_MAX = 2048;
export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const GENERIC_ERROR = "Something went wrong. Please try again later.";

function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

/** GET /api/wishes: the latest wishes, newest first. */
export async function handleGet(store: WishStore): Promise<Response> {
  try {
    const wishes = await store.listRecent(RECENT_LIMIT);
    return json(200, { wishes });
  } catch (error) {
    console.error("GET /api/wishes failed", error);
    return json(500, { error: GENERIC_ERROR });
  }
}

type ParsedWish = { name: string; message: string; token: string };

/** Validates a parsed JSON body. Returns the cleaned wish, or a 400 response. */
export function parseWishBody(body: unknown): ParsedWish | Response {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return json(400, { error: "Invalid request." });
  }
  const { name, message, turnstileToken, website } = body as Record<string, unknown>;
  // Honeypot: a hidden field people never see. Bots that fill it in are turned away.
  if (website !== undefined && website !== "") {
    return json(400, { error: "Your wish couldn't be sent." });
  }
  if (typeof name !== "string" || typeof message !== "string") {
    return json(400, { error: "Please check the form and try again." });
  }
  const cleanName = normalizeName(name);
  const cleanMessage = normalizeMessage(message);
  const fields: FieldErrors = validateWishFields(cleanName, cleanMessage);
  if (typeof turnstileToken !== "string" || !turnstileToken || turnstileToken.length > TOKEN_MAX) {
    fields.turnstile = "Please complete the verification.";
  }
  if (Object.keys(fields).length > 0) {
    return json(400, { error: "Please check the form and try again.", fields });
  }
  return { name: cleanName, message: cleanMessage, token: turnstileToken as string };
}

/** HMAC-SHA256 of the IP, hex encoded, so raw IPs are never stored. */
export async function hashIp(ip: string, key: string): Promise<string> {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(`wishes-rate-limit:v1:${ip}`));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** POST /api/wishes: validate, rate limit, verify Turnstile, then save. */
export async function handlePost(request: Request, deps: PostDeps): Promise<Response> {
  const now = deps.now ?? Date.now;
  const newId = deps.newId ?? (() => crypto.randomUUID());
  const requestUrl = new URL(request.url);

  // Same-origin only: browsers send Origin on cross-site POSTs, and no CORS headers are ever returned.
  const origin = request.headers.get("Origin");
  if (origin !== null) {
    let originHost: string | null = null;
    try {
      originHost = new URL(origin).host;
    } catch {
      // Malformed or "null" origin: treated as cross-origin.
    }
    if (originHost !== requestUrl.host) return json(403, { error: "Forbidden." });
  }

  if (!(request.headers.get("Content-Type") ?? "").toLowerCase().startsWith("application/json")) {
    return json(415, { error: "Invalid request." });
  }
  const declaredLength = Number(request.headers.get("Content-Length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) return json(413, { error: "Your message is too long." });

  let text: string;
  try {
    text = await request.text();
  } catch {
    return json(400, { error: "Invalid request." });
  }
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    return json(413, { error: "Your message is too long." });
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json(400, { error: "Invalid request." });
  }
  const parsed = parseWishBody(body);
  if (parsed instanceof Response) return parsed;

  if (!deps.verify || !deps.hashKey) {
    console.error("POST /api/wishes: TURNSTILE_SECRET_KEY is not configured");
    return json(500, { error: GENERIC_ERROR });
  }

  const ip = request.headers.get("CF-Connecting-IP");
  try {
    const keyHash = await hashIp(ip ?? "unknown", deps.hashKey);
    const t = now();
    await deps.store.pruneRateLimits(t - RATE_LIMIT_KEEP_MS).catch((error) => {
      console.error("Pruning rate limits failed", error);
    });
    const allowed = await deps.store.consumeRateLimit(keyHash, t, t - RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX);
    if (!allowed) {
      return json(
        429,
        { error: "You've sent several wishes in a short time. Please try again in a few minutes." },
        { "Retry-After": String(RATE_LIMIT_WINDOW_MS / 1000) },
      );
    }
  } catch (error) {
    console.error("POST /api/wishes rate limit failed", error);
    return json(500, { error: GENERIC_ERROR });
  }

  let verification: TurnstileResult;
  try {
    verification = await deps.verify(parsed.token, ip);
  } catch (error) {
    console.error("Turnstile Siteverify request failed", error);
    return json(502, { error: "We couldn't verify your submission. Please try again." });
  }
  const acceptedHosts = [requestUrl.hostname, ...(deps.extraHostnames ?? [])];
  if (!verification.success || !verification.hostname || !acceptedHosts.includes(verification.hostname)) {
    return json(403, {
      error: "Verification failed. Please try again.",
      fields: { turnstile: "Verification failed. Please try again." },
    });
  }

  try {
    const wish = await deps.store.insert(newId(), parsed.name, parsed.message);
    return json(201, { wish });
  } catch (error) {
    console.error("POST /api/wishes insert failed", error);
    return json(500, { error: GENERIC_ERROR });
  }
}

/** Turnstile verifier that calls Cloudflare's Siteverify endpoint. The secret never leaves the server. */
export function createTurnstileVerifier(secret: string, fetchImpl: typeof fetch = fetch): TurnstileVerifier {
  return async (token, remoteIp) => {
    const form = new URLSearchParams({ secret, response: token, idempotency_key: crypto.randomUUID() });
    if (remoteIp) form.set("remoteip", remoteIp);
    const response = await fetchImpl(SITEVERIFY_URL, { method: "POST", body: form });
    if (!response.ok) throw new Error(`Siteverify responded ${response.status}`);
    const data = (await response.json()) as { success?: unknown; hostname?: unknown };
    return {
      success: data.success === true,
      hostname: typeof data.hostname === "string" ? data.hostname : undefined,
    };
  };
}
