import type { Metadata } from "next";
import Link from "next/link";
import { StoryWindows } from "@/components/archive/StoryWindows";
import s from "./stories.module.css";

export const metadata: Metadata = {
  title: "Příběhy",
  description:
    "Osm živých oken do Evropy: studium, stáže, výuka a výměny mládeže. Modelové příběhy k 40 letům Erasmu.",
};

export default function StoriesPage() {
  return (
    <main id="main">
      <StoryWindows />
      <aside className={s.invite}>
        <p>
          Příběhy jsou modelové. Záběry jsou z&nbsp;fotobanky a&nbsp;zvuky
          z&nbsp;různých míst. Jen dokreslují atmosféru.
        </p>
        <Link className="pill" href="/zapojte-se#pribeh">Přidat svůj příběh</Link>
      </aside>
    </main>
  );
}
