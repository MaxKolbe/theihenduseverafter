const pending = new Map<string, Promise<void>>();

/**
 * Adds an external script to the page once, however many times it's requested
 * (React StrictMode runs effects twice in development). A failed load is forgotten,
 * so a later call can retry.
 */
export function loadScript(src: string): Promise<void> {
  let promise = pending.get(src);
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        pending.delete(src);
        script.remove();
        reject(new Error(`Failed to load ${src}`));
      };
      document.body.append(script);
    });
    pending.set(src, promise);
  }
  return promise;
}
