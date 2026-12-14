/** D1 implementation of WishStore. Every query uses prepared statements with bound values. */
import type { D1Database } from "./types.ts";
import type { Wish, WishStore } from "./wishes.ts";

export function d1Store(db: D1Database): WishStore {
  return {
    async listRecent(limit) {
      const { results } = await db
        .prepare("SELECT id, name, message, created_at FROM wishes ORDER BY created_at DESC, id DESC LIMIT ?1")
        .bind(limit)
        .all<Wish>();
      return results;
    },

    async insert(id, name, message) {
      const wish = await db
        .prepare(
          "INSERT INTO wishes (id, name, message) VALUES (?1, ?2, ?3) RETURNING id, name, message, created_at",
        )
        .bind(id, name, message)
        .first<Wish>();
      if (!wish) throw new Error("Insert returned no row");
      return wish;
    },

    // One statement, so the count check and the insert can't be split by a parallel request.
    async consumeRateLimit(keyHash, now, since, max) {
      const result = await db
        .prepare(
          `INSERT INTO rate_limits (key_hash, created_at)
           SELECT ?1, ?2
           WHERE (SELECT COUNT(*) FROM rate_limits WHERE key_hash = ?1 AND created_at > ?3) < ?4`,
        )
        .bind(keyHash, now, since, max)
        .run();
      return result.meta.changes > 0;
    },

    async pruneRateLimits(before) {
      await db.prepare("DELETE FROM rate_limits WHERE created_at < ?1").bind(before).run();
    },
  };
}
