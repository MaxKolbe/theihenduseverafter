import type { ComponentType } from "react";
import Welcome from "@/sections/Welcome";
import OurStory from "@/sections/OurStory";
import WeddingProgram from "@/sections/WeddingProgram";
import OrderOfService from "@/sections/OrderOfService";
import WellWishes from "@/sections/WellWishes";
import SupportUs from "@/sections/SupportUs";
import Gallery from "@/sections/Gallery";

export type SiteSection = {
  /** Stable anchor ID, used for deep links such as /#gallery. */
  id: string;
  /** Navigation label and section heading. */
  label: string;
  Component: ComponentType;
  /** Set when the section renders its own <h2 id="{id}-heading"> instead of the label. */
  ownHeading?: boolean;
};

/** Single source for section order, labels and IDs (setup.md §5). */
export const sections: readonly SiteSection[] = [
  { id: "welcome", label: "Welcome", Component: Welcome },
  { id: "our-story", label: "Our Story", Component: OurStory },
  { id: "order-of-service", label: "Order Of Service", Component: OrderOfService },
  { id: "wedding-program", label: "Wedding Program", Component: WeddingProgram },
  { id: "well-wishes", label: "Well wishes", Component: WellWishes },
  { id: "support-us", label: "Support us", Component: SupportUs, ownHeading: true },
  { id: "gallery", label: "Gallery", Component: Gallery, ownHeading: true },
];

export const sectionIds: readonly string[] = sections.map((s) => s.id);
