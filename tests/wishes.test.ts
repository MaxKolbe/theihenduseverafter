/** Unit tests for the Well wishes API logic. Run with `npm test` (Node's built-in test runner). */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  handleGet,
  handlePost,
  createTurnstileVerifier,
  hashIp,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  type PostDeps,
  type TurnstileVerifier,
  type Wish,
  type WishStore,
} from "../server/wishes.ts";
import { normalizeMessage, normalizeName } from "../shared/wishRules.ts";

const HOST = "wedding.example";
const URL_ = `https://${HOST}/api/wishes`;

/** In-memory WishStore, mirroring the D1 queries' behaviour. */
function memoryStore(options: { fail?: "list" | "insert" | "rate" } = {}) {
  const wishes: Wish[] = [];
  const attempts: { keyHash: string; at: number }[] = [];
  let seq = 0;
  const store: WishStore = {
    async listRecent(limit) {
      if (options.fail === "list") throw new Error("D1_ERROR: no such table: wishes");
      return [...wishes].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, limit);
    },
    async insert(id, name, message) {
      if (options.fail === "insert") throw new Error("D1_ERROR: SQLITE_CONSTRAINT secret internals");
      const wish = { id, name, message, created_at: new Date(Date.UTC(2026, 11, 1, 0, 0, seq++)).toISOString() };
      wishes.push(wish);
      return wish;
    },
    async consumeRateLimit(keyHash, now, since, max) {
      if (options.fail === "rate") throw new Error("D1_ERROR");
      const recent = attempts.filter((a) => a.keyHash === keyHash && a.at > since).length;
      if (recent >= max) return false;
      attempts.push({ keyHash, at: now });
      return true;
    },
    async pruneRateLimits(before) {
      for (let i = attempts.length - 1; i >= 0; i--) if (attempts[i].at < before) attempts.splice(i, 1);
    },
  };
  return { store, wishes, attempts };
}

const passVerifier: TurnstileVerifier = async () => ({ success: true, hostname: HOST });

function deps(overrides: Partial<PostDeps> = {}): PostDeps {
  return {
    store: memoryStore().store,
    verify: passVerifier,
    hashKey: "test-secret",
    now: () => 1_000_000_000_000,
    newId: () => "id-1",
    ...overrides,
  };
}

function post(
  body: unknown,
  { headers = {}, raw }: { headers?: Record<string, string>; raw?: string } = {},
): Request {
  return new Request(URL_, {
    method: "POST",
    headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.7", ...headers },
    body: raw ?? JSON.stringify(body),
  });
}

const valid = { name: "Ada", message: "Congratulations!", turnstileToken: "XXXX.DUMMY.TOKEN.XXXX", website: "" };

async function read(response: Response) {
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

describe("GET /api/wishes", () => {
  it("returns wishes newest first in a predictable shape", async () => {
    const { store } = memoryStore();
    await store.insert("a", "First", "One");
    await store.insert("b", "Second", "Two");
    const { status, body } = await read(await handleGet(store));
    assert.equal(status, 200);
    const wishes = body.wishes as Wish[];
    assert.deepEqual(wishes.map((w) => w.id), ["b", "a"]);
    assert.deepEqual(Object.keys(wishes[0]).sort(), ["created_at", "id", "message", "name"]);
  });

  it("returns an empty list when there are no wishes", async () => {
    const { body } = await read(await handleGet(memoryStore().store));
    assert.deepEqual(body, { wishes: [] });
  });

  it("hides database errors behind a generic 500", async () => {
    const response = await handleGet(memoryStore({ fail: "list" }).store);
    const text = await response.text();
    assert.equal(response.status, 500);
    assert.doesNotMatch(text, /D1_ERROR|table/);
  });
});

describe("POST /api/wishes", () => {
  it("saves a valid wish and returns it with 201", async () => {
    const mem = memoryStore();
    const { status, body } = await read(await handlePost(post(valid), deps({ store: mem.store })));
    assert.equal(status, 201);
    assert.deepEqual((body.wish as Wish).name, "Ada");
    assert.equal(mem.wishes.length, 1);
  });

  it("stores trimmed, normalized text", async () => {
    const mem = memoryStore();
    await handlePost(post({ ...valid, name: "  Ada ‮ Lovelace ", message: " Hi\r\n\r\n\r\nthere " }), deps({ store: mem.store }));
    assert.equal(mem.wishes[0].name, "Ada Lovelace");
    assert.equal(mem.wishes[0].message, "Hi\n\nthere");
  });

  for (const [label, patch, field] of [
    ["empty name", { name: "" }, "name"],
    ["whitespace-only name", { name: "   \t " }, "name"],
    ["name over 60 characters", { name: "a".repeat(61) }, "name"],
    ["empty message", { message: "" }, "message"],
    ["whitespace-only message", { message: " \n\n " }, "message"],
    ["message over 500 characters", { message: "m".repeat(501) }, "message"],
    ["missing Turnstile token", { turnstileToken: "" }, "turnstile"],
  ] as const) {
    it(`rejects ${label} with a field error`, async () => {
      const mem = memoryStore();
      const { status, body } = await read(await handlePost(post({ ...valid, ...patch }), deps({ store: mem.store })));
      assert.equal(status, 400);
      assert.ok((body.fields as Record<string, string>)[field]);
      assert.equal(mem.wishes.length, 0);
    });
  }

  it("accepts exactly 60 and 500 characters, counting an emoji as one", async () => {
    const name = "😀".repeat(60);
    const { status } = await read(await handlePost(post({ ...valid, name, message: "m".repeat(500) }), deps()));
    assert.equal(status, 201);
  });

  it("rejects a filled-in honeypot", async () => {
    const mem = memoryStore();
    const { status } = await read(await handlePost(post({ ...valid, website: "http://spam" }), deps({ store: mem.store })));
    assert.equal(status, 400);
    assert.equal(mem.wishes.length, 0);
  });

  it("rejects malformed JSON, non-objects and wrong types", async () => {
    assert.equal((await handlePost(post(null, { raw: "{not json" }), deps())).status, 400);
    assert.equal((await handlePost(post([1, 2]), deps())).status, 400);
    assert.equal((await handlePost(post({ ...valid, name: 42 }), deps())).status, 400);
  });

  it("rejects a non-JSON content type", async () => {
    const response = await handlePost(post(valid, { headers: { "Content-Type": "text/plain" } }), deps());
    assert.equal(response.status, 415);
  });

  it("rejects oversized bodies", async () => {
    const big = JSON.stringify({ ...valid, message: "x".repeat(5000) });
    assert.equal((await handlePost(post(null, { raw: big }), deps())).status, 413);
    const declared = post(valid, { headers: { "Content-Length": "999999" } });
    assert.equal((await handlePost(declared, deps())).status, 413);
  });

  it("rejects cross-origin requests and allows same-origin ones", async () => {
    const cross = await handlePost(post(valid, { headers: { Origin: "https://evil.example" } }), deps());
    assert.equal(cross.status, 403);
    assert.equal(cross.headers.get("Access-Control-Allow-Origin"), null);
    const nullOrigin = await handlePost(post(valid, { headers: { Origin: "null" } }), deps());
    assert.equal(nullOrigin.status, 403);
    const same = await handlePost(post(valid, { headers: { Origin: `https://${HOST}` } }), deps());
    assert.equal(same.status, 201);
  });

  it("rejects an unsuccessful Turnstile verification", async () => {
    const mem = memoryStore();
    const verify: TurnstileVerifier = async () => ({ success: false });
    const { status } = await read(await handlePost(post(valid), deps({ store: mem.store, verify })));
    assert.equal(status, 403);
    assert.equal(mem.wishes.length, 0);
  });

  it("rejects a Turnstile hostname that doesn't match the request", async () => {
    const verify: TurnstileVerifier = async () => ({ success: true, hostname: "other.example" });
    assert.equal((await handlePost(post(valid), deps({ verify }))).status, 403);
  });

  it("accepts the test hostname only when explicitly allowed (local dev)", async () => {
    const verify: TurnstileVerifier = async () => ({ success: true, hostname: "example.com" });
    assert.equal((await handlePost(post(valid), deps({ verify }))).status, 403);
    assert.equal((await handlePost(post(valid), deps({ verify, extraHostnames: ["example.com"] }))).status, 201);
  });

  it("returns 502 when Siteverify can't be reached", async () => {
    const verify: TurnstileVerifier = async () => {
      throw new Error("network down");
    };
    const response = await handlePost(post(valid), deps({ verify }));
    assert.equal(response.status, 502);
    assert.doesNotMatch(await response.text(), /network down/);
  });

  it("fails closed with a generic 500 when the secret isn't configured", async () => {
    const response = await handlePost(post(valid), deps({ verify: undefined, hashKey: undefined }));
    assert.equal(response.status, 500);
  });

  it("allows five submissions per IP in ten minutes, then returns 429, then resets", async () => {
    const mem = memoryStore();
    let clock = 1_000_000_000_000;
    const d = deps({ store: mem.store, now: () => clock });
    for (let i = 0; i < RATE_LIMIT_MAX; i++) assert.equal((await handlePost(post(valid), d)).status, 201);
    const limited = await handlePost(post(valid), d);
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("Retry-After"));
    // A different IP isn't affected.
    assert.equal((await handlePost(post(valid, { headers: { "CF-Connecting-IP": "198.51.100.2" } }), d)).status, 201);
    clock += RATE_LIMIT_WINDOW_MS + 1;
    assert.equal((await handlePost(post(valid), d)).status, 201);
  });

  it("stores only a keyed hash of the IP", async () => {
    const mem = memoryStore();
    await handlePost(post(valid), deps({ store: mem.store }));
    const stored = mem.attempts[0].keyHash;
    assert.match(stored, /^[0-9a-f]{64}$/);
    assert.ok(!stored.includes("203.0.113.7"));
    assert.equal(stored, await hashIp("203.0.113.7", "test-secret"));
    assert.notEqual(stored, await hashIp("203.0.113.7", "another-secret"));
  });

  it("hides database errors behind a generic 500", async () => {
    for (const fail of ["insert", "rate"] as const) {
      const response = await handlePost(post(valid), deps({ store: memoryStore({ fail }).store }));
      assert.equal(response.status, 500);
      assert.doesNotMatch(await response.text(), /D1_ERROR|SQLITE|secret internals/);
    }
  });

  it("sends no-store and nosniff headers", async () => {
    const response = await handlePost(post(valid), deps());
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  });
});

describe("Turnstile verifier", () => {
  it("posts the secret, token and IP to Siteverify and reads the result", async () => {
    let sent: URLSearchParams | undefined;
    const fakeFetch = (async (_url: string, init: RequestInit) => {
      sent = init.body as URLSearchParams;
      return new Response(JSON.stringify({ success: true, hostname: HOST }), { status: 200 });
    }) as unknown as typeof fetch;
    const result = await createTurnstileVerifier("s3cret", fakeFetch)("tok", "203.0.113.7");
    assert.deepEqual(result, { success: true, hostname: HOST });
    assert.equal(sent?.get("secret"), "s3cret");
    assert.equal(sent?.get("response"), "tok");
    assert.equal(sent?.get("remoteip"), "203.0.113.7");
  });

  it("throws when Siteverify responds with an error status", async () => {
    const fakeFetch = (async () => new Response("", { status: 500 })) as unknown as typeof fetch;
    await assert.rejects(createTurnstileVerifier("s", fakeFetch)("tok", null));
  });
});

describe("shared normalization", () => {
  it("keeps emoji intact and strips invisible control characters", () => {
    assert.equal(normalizeName("👨‍👩‍👧 Family​"), "👨‍👩‍👧 Family");
    assert.equal(normalizeMessage("a\u0007b\tc"), "ab c");
  });
});
