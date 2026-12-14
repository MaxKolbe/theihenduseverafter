import FlowerListItem from "@/components/FlowerListItem";
import { orderOfService, type Hymn } from "@/config/orderOfService";

/** Order of Service (setup.md §9.4). The content lives in config/orderOfService.ts. */
export default function OrderOfService() {
  return (
    <ol className="space-y-6">
      {orderOfService.map(({ title, hymn, list }) => (
        <FlowerListItem key={title} title={title}>
          {hymn && <HymnText hymn={hymn} />}
          {list && <NumberedList items={list} />}
        </FlowerListItem>
      ))}
    </ol>
  );
}

function HymnText({ hymn }: { hymn: Hymn }) {
  return (
    <div className="mt-4">
      <h3 className="font-text text-sm font-bold tracking-[0.2em] text-burgundy uppercase">
        {hymn.title}
      </h3>
      <ol className="mt-4 space-y-5">
        {hymn.verses.map((lines, i) => (
          <li key={i} className="grid grid-cols-[1.25rem_1fr] gap-x-2">
            <span className="font-text text-sm font-bold text-burgundy/70 lining-nums">{i + 1}</span>
            <div className="space-y-3">
              <Lines lines={lines} />
              {hymn.refrain &&
                (i === 0 ? (
                  <div>
                    <p className="text-sm font-bold tracking-[0.15em] text-burgundy/80 uppercase">Refrain</p>
                    <Lines lines={hymn.refrain} italic />
                  </div>
                ) : (
                  <p className="text-sm font-bold tracking-[0.15em] text-burgundy/80 uppercase">Refrain</p>
                ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Compact numbered list (order of photography): numbers styled like hymn verse numbers,
 * tight spacing, two columns where the column is wide enough (narrow layout on tablets).
 */
function NumberedList({ items }: { items: readonly string[] }) {
  return (
    <ol className="mt-4 gap-x-8 sm:columns-2 wide:columns-1">
      {items.map((item, i) => (
        <li key={item} className="grid break-inside-avoid grid-cols-[1.75rem_1fr] gap-x-2 py-1">
          <span className="pt-0.5 font-text text-sm font-bold text-burgundy/70 lining-nums tabular-nums">
            {i + 1}
          </span>
          <p className="text-base leading-snug lining-nums">{item}</p>
        </li>
      ))}
    </ol>
  );
}

function Lines({ lines, italic = false }: { lines: readonly string[]; italic?: boolean }) {
  return (
    <p className={`text-base leading-relaxed wide:text-lg ${italic ? "italic" : ""}`}>
      {lines.map((line, i) => (
        // Hanging indent: a wrapped line continues indented, so each hymn line stays distinct.
        <span key={i} className="block pl-4 -indent-4">
          {line}
        </span>
      ))}
    </p>
  );
}
