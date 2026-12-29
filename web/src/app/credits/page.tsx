import type { Metadata } from "next";
import Image from "next/image";
import { PageIntro } from "@/components/pages/PageIntro";
import images from "@/content/media-images.json";
import media from "@/content/media.json";
import s from "@/components/pages/Prose.module.css";
import c from "./credits.module.css";

export const metadata: Metadata = {
  title: "Autoři fotografií",
  description: "Autoři dobových fotografií na webu Erasmus+ navždy.",
};

/* Jakub 29. 12. 2026: no sources in the scenes. The licences of the period
   photographs still ask for the author's name, so it stands here and only here. */
const used = ["ar-1987-rada", "ar-2004-vitejte", "ar-2017-svalbard"];
const shots = media.filter((m) => used.includes(m.id)).map((m) => ({ ...m, ...images.find((i) => i.id === m.id) }));

export default function Credits() {
  return (
    <main id="main" className={s.page}>
      <PageIntro
        title="Autoři fotografií"
        lead={"Tři dobové snímky z\u00a0historie Erasmu a\u00a0jejich autoři. Ostatní fotografie a\u00a0záběry jsou ilustrační."}
        prints={shots.map(({ file, alt }) => ({ src: file, alt }))}
      />
      <ul className={`sheet ${c.authors}`}>
        {shots.map((shot) => (
          <li key={shot.id}>
            <div className={c.photo}><Image src={shot.file} alt="" fill sizes="(max-width: 767px) 100vw, 32vw" /></div>
            <h2>{shot.alt}</h2>
            <p><a href={shot.sourceUrl}>{shot.credit}</a>, {shot.license}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
