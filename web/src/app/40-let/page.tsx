import type { Metadata } from "next";
import { NextPage } from "@/components/next/NextPage";
import { YearGates } from "@/components/years/YearGates";

export const metadata: Metadata = {
  title: "40 let v pohybu",
  description:
    "Od vzniku Erasmu v roce 1987 přes zapojení Česka v roce 1998 až k výročí v roce 2027. Milníky s dobovými fotografiemi a uvedenými zdroji.",
};

export default function YearsPage() {
  return (
    <main id="main">
      <YearGates />
      <NextPage to="/pribehy" />
    </main>
  );
}
