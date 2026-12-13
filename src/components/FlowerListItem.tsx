import type { ReactNode } from "react";
import FlowerIcon from "@/components/FlowerIcon";

/**
 * One item in a flower-bulleted list (Wedding Program, Order Of Service): a burgundy
 * flower, the item's title, and optional content underneath. Use inside <ol className="space-y-6">.
 */
export default function FlowerListItem({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <li className="grid grid-cols-[1.5rem_1fr] gap-x-4">
      <FlowerIcon className="mt-1 size-6 text-burgundy" />
      <div>
        <p className="text-lg font-bold wide:text-xl">{title}</p>
        {children}
      </div>
    </li>
  );
}
