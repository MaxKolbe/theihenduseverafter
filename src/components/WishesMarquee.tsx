import { useEffect, useRef, useState, type CSSProperties } from "react";
import CloseButton from "@/components/CloseButton";
import type { Wish } from "@/lib/wishesApi";

/** Each half of the track repeats the wishes up to at least this many cards, so it's always wider than the panel. */
const MIN_CARDS_PER_HALF = 8;
const SECONDS_PER_CARD = 7;

/** Bleeds to the content panel's edges, matching Section's horizontal padding. */
const BLEED = "-mx-6 sm:-mx-10 wide:-mx-12";
const EDGE_FADE =
  "[mask-image:linear-gradient(to_right,transparent,black_1.5rem,black_calc(100%-1.5rem),transparent)]";

/**
 * Continuously scrolling row of wish cards (CSS animation). Pauses on hover and
 * keyboard focus. Copies made for the loop are hidden from screen readers and the
 * keyboard, so each wish is announced once. With reduced motion it becomes a still,
 * sideways-scrollable row.
 */
export default function WishesMarquee({ wishes }: { wishes: readonly Wish[] }) {
  const [openWish, setOpenWish] = useState<Wish | null>(null);
  const repeats = Math.max(1, Math.ceil(MIN_CARDS_PER_HALF / wishes.length));
  const half = Array.from({ length: repeats }, (_, copy) => wishes.map((wish) => ({ wish, copy }))).flat();
  const trackStyle = { "--marquee-duration": `${half.length * SECONDS_PER_CARD}s` } as CSSProperties;

  return (
    <>
      <div className={`${BLEED} ${EDGE_FADE} overflow-hidden py-2 motion-reduce:hidden`}>
        <div
          className="flex w-max animate-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]"
          style={trackStyle}
        >
          <MarqueeHalf items={half} onReadMore={setOpenWish} />
          <MarqueeHalf items={half} onReadMore={setOpenWish} duplicate />
        </div>
      </div>

      {/* Reduced motion: one still row the visitor scrolls sideways, each wish once. */}
      <ul
        aria-label="Guest wishes"
        className={`${BLEED} hidden snap-x snap-mandatory gap-5 overflow-x-auto px-6 pt-2 pb-4 sm:px-10 wide:px-12 motion-reduce:flex`}
      >
        {wishes.map((wish) => (
          <li key={wish.id} className="flex shrink-0 snap-start">
            <WishCard wish={wish} onReadMore={setOpenWish} />
          </li>
        ))}
      </ul>

      <WishDialog wish={openWish} onClose={() => setOpenWish(null)} />
    </>
  );
}

function MarqueeHalf({
  items,
  onReadMore,
  duplicate = false,
}: {
  items: { wish: Wish; copy: number }[];
  onReadMore: (wish: Wish) => void;
  duplicate?: boolean;
}) {
  return (
    <ul
      aria-label={duplicate ? undefined : "Guest wishes"}
      aria-hidden={duplicate || undefined}
      inert={duplicate || undefined}
      className="flex gap-5 pr-5"
    >
      {items.map(({ wish, copy }) => {
        const repeat = !duplicate && copy > 0;
        return (
          <li key={`${wish.id}-${copy}`} aria-hidden={repeat || undefined} inert={repeat || undefined} className="flex">
            <WishCard wish={wish} onReadMore={onReadMore} />
          </li>
        );
      })}
    </ul>
  );
}

/** A guest's wish: message (clamped to about 6 lines) and name. Plain text only. */
function WishCard({ wish, onReadMore }: { wish: Wish; onReadMore: (wish: Wish) => void }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [clamped, setClamped] = useState(false);

  // Show "Read more" only when the clamp actually hides text (re-checked once fonts load).
  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const measure = () => setClamped(el.scrollHeight > el.clientHeight + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    let active = true;
    document.fonts?.ready.then(() => active && measure());
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [wish.message]);

  return (
    <figure className="flex w-72 flex-col rounded-2xl border border-blush bg-white p-6 shadow-sm">
      <blockquote className="flex-1">
        <p
          ref={textRef}
          className="line-clamp-6 text-base leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]"
        >
          {wish.message}
        </p>
      </blockquote>
      {clamped && (
        <button
          type="button"
          onClick={() => onReadMore(wish)}
          className="mt-2 self-start font-text text-xs font-bold tracking-[0.2em] text-burgundy uppercase underline-offset-4 hover:underline"
        >
          Read more<span className="sr-only"> of {wish.name}’s wish</span>
        </button>
      )}
      <figcaption className="mt-4 font-text text-sm font-bold tracking-[0.2em] text-burgundy uppercase [overflow-wrap:anywhere]">
        {wish.name}
      </figcaption>
    </figure>
  );
}

/** Full text of one wish, in a native modal dialog (focus trap, Esc, backdrop click). */
function WishDialog({ wish, onClose }: { wish: Wish | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (wish && !dialog.open) dialog.showModal();
    if (!wish && dialog.open) dialog.close();
  }, [wish]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="wish-dialog-name"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100%-2rem))] max-w-none rounded-2xl bg-ivory p-0 text-dark-brown shadow-xl backdrop:bg-dark-brown/50"
    >
      <div className="relative p-6 sm:p-8">
        <CloseButton onClick={() => ref.current?.close()} label="Close wish" />
        <p id="wish-dialog-name" className="pr-10 font-text text-sm font-bold tracking-[0.2em] text-burgundy uppercase">
          {wish?.name}
        </p>
        <p className="mt-4 text-lg leading-relaxed whitespace-pre-line [overflow-wrap:anywhere]">{wish?.message}</p>
      </div>
    </dialog>
  );
}
