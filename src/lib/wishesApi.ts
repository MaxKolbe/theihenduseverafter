import type { FieldErrors } from "../../shared/wishRules";

export type Wish = { id: string; name: string; message: string; created_at: string };

const ENDPOINT = "/api/wishes";

function isWish(value: unknown): value is Wish {
  const w = value as Wish;
  return (
    typeof w === "object" && w !== null &&
    typeof w.id === "string" && typeof w.name === "string" &&
    typeof w.message === "string" && typeof w.created_at === "string"
  );
}

/** GET the latest wishes (newest first). Throws on any failure. */
export async function fetchWishes(signal?: AbortSignal): Promise<Wish[]> {
  const response = await fetch(ENDPOINT, { headers: { Accept: "application/json" }, signal });
  if (!response.ok) throw new Error(`GET ${ENDPOINT} ${response.status}`);
  const data = (await response.json()) as { wishes?: unknown };
  if (!Array.isArray(data.wishes)) throw new Error("Unexpected response");
  return data.wishes.filter(isWish);
}

export type PostWishInput = { name: string; message: string; turnstileToken: string; website: string };
export type PostWishResult =
  | { ok: true; wish: Wish }
  | { ok: false; status: number; error: string; fields?: FieldErrors };

/** POST a new wish. Never throws: network and server errors come back as { ok: false }. */
export async function postWish(input: PostWishInput): Promise<PostWishResult> {
  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(input),
    });
  } catch {
    return { ok: false, status: 0, error: "We couldn't reach the server. Please check your connection and try again." };
  }
  let data: { wish?: unknown; error?: unknown; fields?: unknown } = {};
  try {
    data = await response.json();
  } catch {
    // Non-JSON response (e.g. a gateway error page): fall through to the generic message.
  }
  if (response.status === 201 && isWish(data.wish)) return { ok: true, wish: data.wish };
  return {
    ok: false,
    status: response.status,
    error: typeof data.error === "string" ? data.error : "Something went wrong. Please try again later.",
    fields: typeof data.fields === "object" && data.fields !== null ? (data.fields as FieldErrors) : undefined,
  };
}
