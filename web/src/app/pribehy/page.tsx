import type { Metadata } from "next";
import { SpatialArchive } from "@/components/archive/SpatialArchive";

export const metadata: Metadata = {
  title: "Příběhy",
  description:
    "Archiv cest: studium, stáže, výuka a výměny mládeže. Modelové příběhy k 40 letům Erasmu.",
};

export default function StoriesPage() {
  return (
    <main id="main">
      <SpatialArchive />
    </main>
  );
}
