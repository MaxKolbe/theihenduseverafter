/**
 * Minimal types for the parts of the Cloudflare Pages Functions and D1 APIs this
 * project uses, so no extra type package is needed.
 */
export interface D1Result<T = unknown> {
  results: T[];
  success: boolean;
  meta: { changes: number };
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(): Promise<T | null>;
  all<T = unknown>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB: D1Database;
  /** Encrypted secret (dashboard) or .dev.vars locally. Never sent to the browser. */
  TURNSTILE_SECRET_KEY?: string;
  /** Local development only: extra hostnames accepted from Siteverify (the test secret reports "example.com"). */
  TURNSTILE_ALLOWED_HOSTNAMES?: string;
}

export interface PagesContext<E> {
  request: Request;
  env: E;
  waitUntil(promise: Promise<unknown>): void;
}

export type PagesFunction<E> = (context: PagesContext<E>) => Response | Promise<Response>;
