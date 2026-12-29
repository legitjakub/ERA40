import type { Metadata } from "next";
import { JoinRoad } from "@/components/join/JoinRoad";
import { NextPage } from "@/components/next/NextPage";

export const metadata: Metadata = {
  title: "Sdílet příběh",
  description:
    "Sdílej svou cestu s Erasmem, nech si poslat, jak vyjet, nebo zapoj svou školu či organizaci do 40 let Erasmu.",
};

export default function JoinPage() {
  return (
    <main id="main">
      <JoinRoad />
      <NextPage to="/o-projektu" />
    </main>
  );
}
