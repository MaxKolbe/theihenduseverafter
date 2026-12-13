import FlowerIcon from "@/components/FlowerIcon";

/** Thin blush line, small flower, thin blush line. Decorative only. */
export default function Divider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="h-px w-16 bg-blush" />
      <FlowerIcon className="size-4 text-burgundy/60" />
      <span className="h-px w-16 bg-blush" />
    </div>
  );
}
