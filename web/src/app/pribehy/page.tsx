import type { Metadata } from "next";
import { StoryWindows } from "@/components/archive/StoryWindows";
import { NextPage } from "@/components/next/NextPage";

export const metadata: Metadata = {
  title: "Příběhy",
  description:
    "Osm živých oken do Evropy: tři lidé a pět projektů, každý příběh v pěti slovech.",
};

export default function StoriesPage() {
  return (
    <main id="main">
      <StoryWindows />
      <NextPage to="/tvoje-era" />
    </main>
  );
}
