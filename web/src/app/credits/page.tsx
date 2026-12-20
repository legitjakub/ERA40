import type { Metadata } from "next";
import { CreditsBrowser } from "@/components/pages/CreditsBrowser";
import { PageIntro } from "@/components/pages/PageIntro";
import media from "@/content/media.json";
import s from "@/components/pages/Prose.module.css";

export const metadata: Metadata = {
  title: "Zdroje a kredity",
  description: "Odkud jsou fotografie, záběry, zvuky, mapa a čísla na webu Erasmus+ navždy.",
};

// The pile opens with the archive: the five dated photographs of the history.
const archive = media.filter((m) => m.status === "archival").map((m) => ({ src: m.file, alt: m.alt }));

export default function Credits() {
  return (
    <main id="main" className={s.page}>
      <PageIntro
        title="Zdroje a kredity"
        lead="Odkud jsou fotografie, záběry, zvuky a čísla. Lidé na fotografiích nejsou postavy modelových příběhů."
        prints={archive}
      />
      <CreditsBrowser />
    </main>
  );
}
