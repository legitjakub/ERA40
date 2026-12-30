import type { Metadata } from "next";
import { StoryWindows } from "@/components/archive/StoryWindows";
import { NextPage } from "@/components/next/NextPage";
import { stories } from "@/content/stories";
import { counted } from "@/lib/czech";

const tales = counted(stories.length, "příběhy", "příběhů");

export const metadata: Metadata = {
  title: "Příběhy",
  description: `${tales.number} ${tales.noun} lidí a\u00a0projektů, které Erasmus+ posunul dál. Každý otevře jedno slovo za druhým.`,
};

export default function StoriesPage() {
  return (
    <main id="main" data-rests>
      <StoryWindows />
      <NextPage to="/tvoje-era" />
    </main>
  );
}
