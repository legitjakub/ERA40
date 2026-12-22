import type { Metadata } from "next";
import { YearsStack } from "@/components/years/YearsStack";
import s from "./years.module.css";

export const metadata: Metadata = {
  title: "40 let v pohybu",
  description:
    "Od vzniku Erasmu v roce 1987 přes zapojení Česka v roce 1998 až k výročí v roce 2027. Milníky s dobovými fotografiemi a uvedenými zdroji.",
};

/*
 * Spec 029: the page is the seven covers and nothing else. An empty
 * announcement (there is no programme for 2027 yet) is not a section; the last
 * cover carries the one thing it asked for.
 */
export default function YearsPage() {
  return (
    <main id="main" className={s.page}>
      <YearsStack />
    </main>
  );
}
