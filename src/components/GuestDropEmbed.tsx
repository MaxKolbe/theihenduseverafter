import { memo, useEffect, useRef, useState } from "react";

type GuestDropEmbedProps = {
  eventId: string;
  scriptUrl: string;
  /** Opened by the fallback link if the embed fails to load. */
  guestPageUrl: string;
  /** Hex colour for GuestDrop's buttons and links. */
  accent: string;
};

/** Start loading when the section is within this distance of the viewport. */
const PRELOAD_MARGIN = "800px 0px";
/** If no iframe has appeared by then, show the fallback link. */
const LOAD_TIMEOUT_MS = 15000;

let scriptPromise: Promise<void> | null = null;

/**
 * Adds GuestDrop's script to the page once, however many times this is called
 * (React StrictMode runs effects twice in development). The script finds embeds
 * already on the page and any added later.
 */
function loadScript(src: string): Promise<void> {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null; // allow a retry on a later visit to the section
      script.remove();
      reject(new Error("GuestDrop script failed to load"));
    };
    document.body.append(script);
  });
  return scriptPromise;
}

type Status = "idle" | "loading" | "ready" | "failed";

/**
 * GuestDrop guest photo embed (uploads + shared gallery), loaded only when it nears
 * the viewport. Full width, with no fixed height: GuestDrop sizes its iframe to fit.
 * Shows a link to the guest page instead if the script or iframe doesn't load.
 */
export default function GuestDropEmbed({ eventId, scriptUrl, guestPageUrl, accent }: GuestDropEmbedProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  // Wait until the section approaches the viewport.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || status !== "idle") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setStatus("loading");
        }
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [status]);

  // Once the embed markup is on the page: load the script and watch for its iframe.
  useEffect(() => {
    if (status !== "loading") return;
    const el = wrapperRef.current;
    if (!el) return;

    let settled = false;
    const finish = (next: Status) => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      setStatus(next);
    };
    const observer = new MutationObserver(() => {
      if (el.querySelector("iframe")) finish("ready");
    });
    observer.observe(el, { childList: true, subtree: true });
    const timer = window.setTimeout(() => finish("failed"), LOAD_TIMEOUT_MS);

    loadScript(scriptUrl)
      .then(() => {
        if (el.querySelector("iframe")) finish("ready");
      })
      .catch(() => finish("failed"));

    return () => {
      settled = true;
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [status, scriptUrl]);

  return (
    // Reserve some space only while loading, so the page below doesn't jump as much.
    <div ref={wrapperRef} className={`w-full ${status === "idle" || status === "loading" ? "min-h-64" : ""}`}>
      {status === "failed" ? (
        <div className="rounded-2xl border border-blush bg-white px-6 py-10 text-center">
          <p className="font-body text-xl text-olive">The photo gallery couldn't load here.</p>
          <a
            href={guestPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-full border border-burgundy px-5 py-2 font-text text-xs font-bold tracking-[0.2em] text-burgundy uppercase transition-colors hover:bg-burgundy hover:text-ivory"
          >
            Open the photo page
          </a>
        </div>
      ) : (
        status !== "idle" && <EmbedMarkup eventId={eventId} accent={accent} />
      )}
    </div>
  );
}

/**
 * The official embed markup. Memoised so React never re-renders it: GuestDrop's script
 * reads the attributes once and inserts its iframe inside this element.
 * Keep the GuestDrop link inside: it is the required credit.
 */
const EmbedMarkup = memo(function EmbedMarkup({ eventId, accent }: { eventId: string; accent: string }) {
  return (
    <div
      data-guestdrop={eventId}
      data-view="gallery"
      data-views="upload,gallery"
      data-theme="light"
      data-accent={accent}
      data-font="serif"
      data-surface="none"
      data-heading="off"
      data-title="Guest photos of Chitom & Ihendu's wedding"
    >
      <a href="https://guestdrop.app/">GuestDrop</a>
    </div>
  );
});
