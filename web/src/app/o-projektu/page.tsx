import type { Metadata } from "next";
import { NextPage } from "@/components/next/NextPage";
import { FactThrow } from "@/components/pages/FactThrow";
import { FortyRoad } from "@/components/pages/FortyRoad";
import { WhoBands } from "@/components/pages/WhoBands";
import { Passage } from "@/components/passage/Passage";

export const metadata: Metadata = {
  title: "O projektu",
  description:
    "Digitální výstava ke 40 letům evropského programu Erasmus+. Zahraj si, co je na webu ověřený fakt a co modelový příběh.",
};

export default function AboutPage() {
  return (
    <main id="main">
      <FortyRoad title="Čtyřicet let cest" lines={["Čtyřicet", "let cest"]} lead="Erasmus+ navždy je digitální výstava ke 40 letům evropského programu Erasmus+ (1987–2027). Česko je jeho součástí od roku 1998." />
      <FactThrow />
      <Passage to="teal" lead="sun" thing="swallow" flight={{ x: [1.4, -0.4], y: [0.1, 0.5], turn: [-20, -60], bow: 0.2 }} />
      <WhoBands />
      <NextPage to="/40-let" />
    </main>
  );
}
