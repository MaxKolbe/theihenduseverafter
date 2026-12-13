import { storyEntries } from "@/config/story";

/** Our Story content (setup.md §9.2). The text lives in config/story.ts. */
export default function OurStory() {
  return (
    <div className="space-y-10">
      {storyEntries.map(({ heading, body }, i) => (
        <article key={heading ?? i}>
          {heading && (
            <h3 className="mb-3 font-text text-sm font-bold tracking-[0.2em] text-burgundy uppercase">
              {heading}
            </h3>
          )}
          <div className="max-w-prose space-y-5">
            {body.map((paragraph, j) => (
              <p key={j} className="text-lg leading-relaxed whitespace-pre-line wide:text-xl">
                {paragraph}
              </p>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
