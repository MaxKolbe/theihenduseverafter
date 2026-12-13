import Divider from "@/components/Divider";
import GuestDropEmbed from "@/components/GuestDropEmbed";
import { galleryConfig } from "@/config/gallery";

/** Burgundy (#641521), matching the --color-burgundy theme token. */
const ACCENT = "#641521";

/** Gallery (setup.md §9.8). Renders its own heading (ownHeading in config/sections.ts). */
export default function Gallery() {
  const { mode, guestDrop, archive } = galleryConfig;
  return (
    <div>
      <div className="mx-auto max-w-xl text-center">
        <h2 id="gallery-heading" className="text-5xl text-burgundy sm:text-6xl">
          Through Your Eyes
        </h2>
        <p className="mt-6 font-body text-xl leading-relaxed text-olive wide:text-2xl">
          Every photograph tells a story. Help us preserve the beautiful, unexpected and
          unforgettable moments of our special day.
        </p>
        <Divider className="mt-8" />
      </div>

      <div className="mt-10">
        {mode === "archive" && archive.url ? (
          <div className="text-center">
            <a
              href={archive.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-burgundy px-6 py-2.5 font-text text-xs font-bold tracking-[0.2em] text-burgundy uppercase transition-colors hover:bg-burgundy hover:text-ivory"
            >
              {archive.linkText}
            </a>
          </div>
        ) : (
          <GuestDropEmbed
            eventId={guestDrop.eventId}
            scriptUrl={guestDrop.scriptUrl}
            guestPageUrl={guestDrop.guestPageUrl}
            accent={ACCENT}
          />
        )}
      </div>

      <p className="mt-12 text-center font-body text-lg text-olive italic">
        Our day, through the eyes of those we love.
      </p>
    </div>
  );
}
