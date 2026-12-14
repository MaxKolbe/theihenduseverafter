/**
 * GET /api/wishes and POST /api/wishes (Cloudflare Pages Functions, setup.md §9.6).
 * Thin wrapper: the logic lives in server/wishes.ts.
 */
import { d1Store } from "../../server/d1Store.ts";
import type { Env, PagesFunction } from "../../server/types.ts";
import { createTurnstileVerifier, handleGet, handlePost } from "../../server/wishes.ts";

const unexpected = (error: unknown) => {
  console.error("Unexpected /api/wishes error", error);
  return new Response(JSON.stringify({ error: "Something went wrong. Please try again later." }), {
    status: 500,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
};

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    return await handleGet(d1Store(env.DB));
  } catch (error) {
    return unexpected(error);
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const secret = env.TURNSTILE_SECRET_KEY;
    return await handlePost(request, {
      store: d1Store(env.DB),
      verify: secret ? createTurnstileVerifier(secret) : undefined,
      hashKey: secret,
      extraHostnames: (env.TURNSTILE_ALLOWED_HOSTNAMES ?? "")
        .split(",")
        .map((host) => host.trim())
        .filter(Boolean),
    });
  } catch (error) {
    return unexpected(error);
  }
};
