import { useEffect, useState } from "react";
import FlowerIcon from "@/components/FlowerIcon";
import LeaveWish from "@/components/LeaveWish";
import WishesMarquee from "@/components/WishesMarquee";
import { useNearViewport } from "@/hooks/useNearViewport";
import { fetchWishes, type Wish } from "@/lib/wishesApi";

type LoadState = { status: "loading" } | { status: "error" } | { status: "ready"; wishes: Wish[] };

/** Well wishes guestbook (setup.md §9.6). Wishes load when the section approaches. */
export default function WellWishes() {
  const [ref, near] = useNearViewport<HTMLDivElement>("600px 0px");
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!near) return;
    const controller = new AbortController();
    fetchWishes(controller.signal)
      .then((wishes) => setState({ status: "ready", wishes }))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [near, attempt]);

  const retry = () => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  };

  // Show a new wish straight away, at the front.
  const addWish = (wish: Wish) =>
    setState((current) => ({
      status: "ready",
      wishes: [wish, ...(current.status === "ready" ? current.wishes.filter((w) => w.id !== wish.id) : [])],
    }));

  return (
    <div ref={ref}>
      {state.status === "loading" && <LoadingCards />}

      {state.status === "error" && (
        <div className="rounded-2xl border border-blush bg-white px-6 py-8 text-center">
          <p className="font-body text-xl text-olive">The wishes couldn't load right now.</p>
          <button
            type="button"
            onClick={retry}
            className="mt-4 inline-flex items-center rounded-full border border-burgundy px-5 py-2 font-text text-xs font-bold tracking-[0.2em] text-burgundy uppercase transition-colors hover:bg-burgundy hover:text-ivory"
          >
            Try again
          </button>
        </div>
      )}

      {state.status === "ready" && state.wishes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-blush px-6 py-10 text-center">
          <FlowerIcon className="mx-auto size-6 text-burgundy/70" />
          <p className="mt-3 font-body text-xl text-olive">
            No wishes yet. Be the first to leave Chitom &amp; Ihendu a wish.
          </p>
        </div>
      )}

      {state.status === "ready" && state.wishes.length > 0 && <WishesMarquee wishes={state.wishes} />}

      <div className="mt-10 text-center">
        <LeaveWish onAdded={addWish} />
      </div>
    </div>
  );
}

function LoadingCards() {
  return (
    <div className="-mx-6 overflow-hidden py-2 sm:-mx-10 wide:-mx-12">
      <p className="sr-only" role="status">
        Loading wishes…
      </p>
      <div aria-hidden="true" className="flex gap-5 px-6 sm:px-10 wide:px-12">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 w-72 shrink-0 animate-pulse rounded-2xl border border-blush bg-white/70 motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
