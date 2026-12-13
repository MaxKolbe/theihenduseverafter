import { useEffect, useRef, useState, type ReactNode } from "react";
import Divider from "@/components/Divider";
import { giftAccount } from "@/config/gift";

/** Support us (setup.md §9.7). Renders its own heading (ownHeading in config/sections.ts). */
export default function SupportUs() {
  return (
    <div className="mx-auto max-w-xl text-center">
      <HeartOrnament className="mx-auto h-12 w-14 text-burgundy" />
      <h2 id="support-us-heading" className="mt-4 text-5xl text-burgundy sm:text-6xl">
        With Grateful Hearts
      </h2>
      <p className="mt-6 font-body text-xl leading-relaxed text-olive wide:text-2xl">
        Celebrating with you means the world to us. If you would like to contribute towards
        the beginning of our forever, we would be incredibly grateful.
      </p>

      <Divider className="mt-8" />

      <div className="mx-auto mt-10 max-w-md rounded-2xl border border-blush bg-white px-6 py-8 shadow-sm transition-shadow duration-300 hover:shadow-md motion-reduce:transition-none sm:px-10">
        <GiftIcon className="mx-auto size-8 text-burgundy" />
        <h3 className="mt-2 text-3xl text-burgundy">A Gift of Love</h3>

        <dl className="mt-6 space-y-5">
          <Detail label="Account Name">{giftAccount.accountName}</Detail>
          <Detail label="Bank">{giftAccount.bank}</Detail>
          <Detail label="Account Number">
            <span className="block font-text text-3xl font-bold tracking-[0.12em] text-burgundy lining-nums tabular-nums select-all">
              {giftAccount.accountNumber}
            </span>
            <CopyButton text={giftAccount.accountNumber} className="mt-3" />
          </Detail>
        </dl>
      </div>

      <p className="mt-12 font-body text-lg text-olive italic">With love and appreciation,</p>
      <p className="mt-1 font-body text-2xl font-semibold text-burgundy">Chitom &amp; Ihendu</p>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-text text-xs tracking-[0.2em] text-olive/80 uppercase">{label}</dt>
      <dd className="mt-1 font-body text-xl text-dark-brown">{children}</dd>
    </div>
  );
}

type CopyStatus = "idle" | "copied" | "failed";
const FEEDBACK_MS = 2000;

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, or a page not served over HTTPS: fall back to a hidden textarea.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

/** Copies the text and briefly shows "Copied!". The result is also announced to screen readers. */
function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    const ok = await copyToClipboard(text);
    setStatus(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("idle"), FEEDBACK_MS);
  };

  const copied = status === "copied";
  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Account number copied" : "Copy account number"}
        className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-text text-xs font-bold tracking-[0.2em] uppercase transition-colors duration-300 motion-reduce:transition-none ${
          copied
            ? "border-olive bg-olive text-ivory"
            : "border-blush text-burgundy hover:border-burgundy hover:bg-blush/30"
        } ${className}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.75]">
          {copied ? (
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          ) : (
            <>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3" />
            </>
          )}
        </svg>
        {copied ? "Copied!" : status === "failed" ? "Copy failed" : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Account number copied to clipboard" : status === "failed" ? "Couldn't copy the account number" : ""}
      </span>
    </>
  );
}

/** Heart outline framed by small leaves. Decorative only. */
function HeartOrnament({ className = "" }: { className?: string }) {
  const leaves = [
    { x: 9, y: 25, r: -55 },
    { x: 14.5, y: 35, r: -35 },
    { x: 55, y: 25, r: 55 },
    { x: 49.5, y: 35, r: 35 },
  ];
  return (
    <svg viewBox="0 0 64 56" aria-hidden="true" className={className}>
      <path
        d="M32 49C16 38 8 28.5 11 18.5c2.6-8.6 14.2-10.6 21-1.8 6.8-8.8 18.4-6.8 21 1.8C56 28.5 48 38 32 49Z"
        className="fill-none stroke-current"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {leaves.map(({ x, y, r }) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.2" ry="4.6" transform={`rotate(${r} ${x} ${y})`} className="fill-olive/70" />
      ))}
      <circle cx="32" cy="8" r="1.6" className="fill-current opacity-60" />
      <circle cx="26.5" cy="5.5" r="1" className="fill-current opacity-40" />
      <circle cx="37.5" cy="5.5" r="1" className="fill-current opacity-40" />
    </svg>
  );
}

function GiftIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`fill-none stroke-current stroke-[1.4] ${className}`}>
      <rect x="3.5" y="8.5" width="17" height="4" rx="1" />
      <path d="M5 12.5v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7M12 8.5v12" />
      <path d="M12 8.5C10.5 5 7.5 4.2 6.8 6c-.7 1.9 2.4 2.5 5.2 2.5ZM12 8.5c1.5-3.5 4.5-4.3 5.2-2.5.7 1.9-2.4 2.5-5.2 2.5Z" />
    </svg>
  );
}
