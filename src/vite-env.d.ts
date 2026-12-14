/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Public Turnstile site key (safe in the browser). The secret key never uses a VITE_ variable. */
  readonly VITE_TURNSTILE_SITE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
