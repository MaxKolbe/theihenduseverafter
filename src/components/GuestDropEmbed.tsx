import { memo, useEffect, useState } from "react";
import { useNearViewport } from "@/hooks/useNearViewport";
import { loadScript } from "@/lib/loadScript";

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

type Status = "idle" | "loading" | "ready" | "failed";

/**
 * GuestDrop guest photo embed (uploads + shared gallery), loaded only when it nears
 * the viewport. Full width, with no fixed height: GuestDrop sizes its iframe to fit.
 * Shows a link to the guest page instead if the script or iframe doesn't load.
 */
export default function GuestDropEmbed({ eventId, scriptUrl, guestPageUrl, accent }: GuestDropEmbedProps) {
  const [wrapperRef, near] = useNearViewport<HTMLDivElement>(PRELOAD_MARGIN);
  const [result, setResult] = useState<"pending" | "ready" | "failed">("pending");
  const status: Status = !near ? "idle" : result === "pending" ? "loading" : result;

  // Once the embed markup is on the page: load the script and watch for its iframe.
  useEffect(() => {
    if (status !== "loading") return;
    const el = wrapperRef.current;
    if (!el) return;

    let settled = false;
    const finish = (next: "ready" | "failed") => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      window.clearTimeout(timer);
      setResult(next);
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
  }, [status, scriptUrl, wrapperRef]);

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
