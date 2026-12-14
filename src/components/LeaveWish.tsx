import { useEffect, useRef, useState, type FormEvent } from "react";
import CloseButton from "@/components/CloseButton";
import FlowerIcon from "@/components/FlowerIcon";
import { loadTurnstile, TURNSTILE_SITE_KEY, type TurnstileApi } from "@/lib/turnstile";
import { postWish, type Wish } from "@/lib/wishesApi";
import {
  charCount,
  MESSAGE_MAX,
  NAME_MAX,
  normalizeMessage,
  normalizeName,
  validateWishFields,
  type FieldErrors,
} from "../../shared/wishRules";

type Phase = "form" | "submitting" | "success";
type Errors = FieldErrors & { form?: string };

const PILL =
  "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-text text-xs font-bold tracking-[0.2em] uppercase transition-colors";

/**
 * "Leave a Wish" button and its form dialog (native <dialog>: focus trap, Esc,
 * close button). Protected by Turnstile; the server re-checks everything.
 */
export default function LeaveWish({ onAdded }: { onAdded: (wish: Wish) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>("form");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [widgetError, setWidgetError] = useState<string | null>(null);

  const submitting = phase === "submitting";

  const openDialog = () => {
    setPhase("form");
    setErrors({});
    setWidgetError(null);
    setOpen(true);
    dialogRef.current?.showModal();
    nameRef.current?.focus();
  };
  const closeDialog = () => dialogRef.current?.close();

  // Render the Turnstile widget while the dialog is open; remove it on close.
  useEffect(() => {
    if (!open || !TURNSTILE_SITE_KEY) return;
    const sitekey = TURNSTILE_SITE_KEY;
    let cancelled = false;
    let api: TurnstileApi | undefined;
    loadTurnstile()
      .then((turnstile) => {
        const container = widgetRef.current;
        if (cancelled || !container) return;
        api = turnstile;
        widgetId.current = turnstile.render(container, {
          sitekey,
          theme: "light",
          // "flexible" needs at least 300px; very narrow phones get the compact widget.
          size: container.clientWidth >= 300 ? "flexible" : "compact",
          callback: (newToken) => {
            setToken(newToken);
            setWidgetError(null);
            setErrors((current) => ({ ...current, turnstile: undefined }));
          },
          "expired-callback": () => setToken(null),
          "error-callback": () => {
            setToken(null);
            setWidgetError("The verification couldn't complete. Please try again.");
          },
        });
      })
      .catch(() => {
        if (!cancelled) setWidgetError("The verification couldn't load. Please check your connection and try again.");
      });
    return () => {
      cancelled = true;
      if (api && widgetId.current) api.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [open]);

  // Move focus to the confirmation's Close button after a successful submission.
  useEffect(() => {
    if (phase === "success") successRef.current?.focus();
  }, [phase]);

  /** Turnstile tokens are single-use: get a fresh one after every attempt. */
  const resetWidget = () => {
    setToken(null);
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
  };

  const focusFirstError = (found: FieldErrors) => {
    if (found.name) nameRef.current?.focus();
    else if (found.message) messageRef.current?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || !TURNSTILE_SITE_KEY) return;
    const cleanName = normalizeName(name);
    const cleanMessage = normalizeMessage(message);
    const found: FieldErrors = validateWishFields(cleanName, cleanMessage);
    if (!token) found.turnstile = "Please complete the verification below.";
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError(found);
      return;
    }

    setErrors({});
    setPhase("submitting");
    const result = await postWish({
      name: cleanName,
      message: cleanMessage,
      turnstileToken: token as string,
      website: honeypotRef.current?.value ?? "",
    });
    resetWidget();
    if (result.ok) {
      onAdded(result.wish);
      setName("");
      setMessage("");
      setPhase("success");
    } else {
      const fields = result.fields ?? {};
      setErrors({ ...fields, form: result.error });
      setPhase("form");
      focusFirstError(fields);
    }
  };

  const messageCount = charCount(message);

  return (
    <>
      <button type="button" onClick={openDialog} aria-haspopup="dialog" className={`${PILL} bg-burgundy text-ivory hover:bg-burgundy/90`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 fill-none stroke-current stroke-[1.5]">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
        </svg>
        Leave a Wish
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="leave-wish-title"
        onClose={() => {
          setOpen(false);
          setToken(null);
        }}
        onCancel={(e) => {
          if (submitting) e.preventDefault(); // don't lose a request mid-flight
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && !submitting) closeDialog();
        }}
        className="m-auto max-h-[calc(100dvh-1rem)] w-[min(34rem,calc(100%-1rem))] max-w-none rounded-2xl bg-ivory p-0 text-left text-dark-brown shadow-xl backdrop:bg-dark-brown/50"
      >
        <div className="relative px-4 py-6 sm:px-8 sm:py-8">
          <CloseButton onClick={closeDialog} label="Close" disabled={submitting} />

          {/* Confirmation */}
          <div hidden={phase !== "success"} className="py-6 text-center">
            <FlowerIcon className="mx-auto size-8 text-burgundy" />
            <p className="mt-3 font-heading text-5xl text-burgundy">Thank you!</p>
            <p className="mt-4 text-lg">Your wish has been added to the guestbook.</p>
            <button ref={successRef} type="button" onClick={closeDialog} className={`${PILL} mt-8 border border-burgundy text-burgundy hover:bg-burgundy hover:text-ivory`}>
              Close
            </button>
          </div>

          {/* Form: kept mounted (just hidden) so the Turnstile widget isn't torn down. */}
          <form hidden={phase === "success"} onSubmit={submit} noValidate>
            <h3 id="leave-wish-title" className="pr-10 text-4xl text-burgundy sm:text-5xl">
              Leave a Wish
            </h3>

            {!TURNSTILE_SITE_KEY && (
              <p role="alert" className="mt-4 rounded-lg border border-burgundy/40 bg-blush/30 p-3 text-sm">
                Wishes can't be sent right now: the site's verification isn't set up.
                {import.meta.env.DEV && " Set VITE_TURNSTILE_SITE_KEY (see .env.example)."}
              </p>
            )}

            <div className="mt-6">
              <label htmlFor="wish-name" className="font-text text-xs font-bold tracking-[0.2em] text-burgundy uppercase">
                Your name
              </label>
              <input
                ref={nameRef}
                id="wish-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "wish-name-error" : undefined}
                className="mt-2 block w-full rounded-lg border border-blush bg-white px-4 py-3 font-text text-base focus:border-burgundy aria-invalid:border-burgundy"
              />
              {errors.name && (
                <p id="wish-name-error" className="mt-1.5 text-sm text-burgundy">{errors.name}</p>
              )}
            </div>

            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="wish-message" className="font-text text-xs font-bold tracking-[0.2em] text-burgundy uppercase">
                  Your wish
                </label>
                <span
                  aria-hidden="true"
                  className={`font-text text-xs lining-nums tabular-nums ${messageCount > MESSAGE_MAX ? "font-bold text-burgundy" : "text-olive/70"}`}
                >
                  {messageCount}/{MESSAGE_MAX}
                </span>
              </div>
              <textarea
                ref={messageRef}
                id="wish-message"
                name="message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={`wish-message-hint${errors.message ? " wish-message-error" : ""}`}
                className="mt-2 block w-full resize-y rounded-lg border border-blush bg-white px-4 py-3 font-text text-base leading-relaxed focus:border-burgundy aria-invalid:border-burgundy"
              />
              <p id="wish-message-hint" className="sr-only">
                Up to {MESSAGE_MAX} characters. Your name: up to {NAME_MAX} characters.
              </p>
              {errors.message && (
                <p id="wish-message-error" className="mt-1.5 text-sm text-burgundy">{errors.message}</p>
              )}
            </div>

            {/* Honeypot: hidden from people; bots that fill it in are rejected by the server. */}
            <div aria-hidden="true" className="absolute left-[-9999px] h-px w-px overflow-hidden">
              <label htmlFor="wish-website">Leave this field empty</label>
              <input ref={honeypotRef} id="wish-website" name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            <div className="mt-6">
              <div ref={widgetRef} className="min-h-16.25 w-full" />
              {(errors.turnstile || widgetError) && (
                <p className="mt-1.5 text-sm text-burgundy">{errors.turnstile ?? widgetError}</p>
              )}
            </div>

            {errors.form && (
              <p role="alert" className="mt-5 rounded-lg border border-burgundy/40 bg-blush/30 p-3 text-sm">
                {errors.form}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !TURNSTILE_SITE_KEY}
              aria-disabled={submitting || !TURNSTILE_SITE_KEY}
              className={`${PILL} mt-6 w-full bg-burgundy text-ivory hover:bg-burgundy/90 disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {submitting ? "Sending…" : "Send your wish"}
            </button>
          </form>
        </div>
      </dialog>
    </>
  );
}
