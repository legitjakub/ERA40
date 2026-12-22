import { Hero } from "@/components/hero/Hero";
import { HomeStage } from "@/components/home/HomeStage";
import { PeopleIntro } from "@/components/people/PeopleIntro";
import { ImpactChain } from "@/components/impact/ImpactChain";
import { StoryWindows } from "@/components/archive/StoryWindows";
import { EuropeYears } from "@/components/map/EuropeYears";
import { DotNumbers } from "@/components/dots/DotNumbers";
import { Future } from "@/components/future/Future";

export default function HomePage() {
  return (
    <main id="main">
      <link
        rel="preload"
        as="image"
        href="/media/hero/hero-mobile.avif"
        media="(max-width: 767px)"
        fetchPriority="high"
      />
      <link
        rel="preload"
        as="image"
        href="/media/hero/hero-desktop.avif"
        media="(min-width: 768px)"
        fetchPriority="high"
      />
        <Hero />
        <HomeStage />
        <PeopleIntro />
        <ImpactChain />
        <EuropeYears />
        <StoryWindows chapter />
        {/* Návrat (#tehdy-ted) was removed on 17. 12. 2026; old links land here. */}
        <span id="tehdy-ted" aria-hidden="true" style={{ position: "absolute", marginTop: "calc(var(--sheet-r) * -1)" }} />
        <DotNumbers />
        <Future />
    </main>
  );
}
