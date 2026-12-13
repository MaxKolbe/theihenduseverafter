import FlowerListItem from "@/components/FlowerListItem";
import { weddingProgram } from "@/config/weddingProgram";

/** Wedding Program (setup.md §9.3). The items live in config/weddingProgram.ts. */
export default function WeddingProgram() {
  return (
    <ol className="space-y-6">
      {weddingProgram.map((item) => (
        <FlowerListItem key={item} title={item} />
      ))}
    </ol>
  );
}
