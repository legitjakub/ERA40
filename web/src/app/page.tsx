import { Hero } from "@/components/hero/Hero";
import { Suitcase } from "@/components/suitcase/Suitcase";
import { BeforeAfter } from "@/components/circle/BeforeAfter";
import { StoryWindows } from "@/components/archive/StoryWindows";
import { EuropeYears } from "@/components/map/EuropeYears";
import { Numbers } from "@/components/numbers/Numbers";
import { YourWay } from "@/components/line/YourWay";
import { Passage } from "@/components/passage/Passage";
import { Ahead } from "@/components/ui/Ahead";

export default function HomePage() {
  return (
    <main id="main" data-parts>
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
        <Suitcase />
        <StoryWindows chapter />
        <Passage thing="swallow" flight={{ x: [-0.18, 1.16], y: [0.05, 0.02], turn: [-6, 14], bow: 0.42 }} />
        <BeforeAfter />
        <Passage to="teal" lead="coral" thing="globe" flight={{ x: [0.86, 0.8], y: [-0.42, 0.62], turn: [-40, 70] }} />
        <EuropeYears />
        {/* Návrat (#tehdy-ted) was removed on 17. 12. 2026; old links land here. */}
        <span id="tehdy-ted" aria-hidden="true" style={{ position: "absolute" }} />
        <Passage to="orange" lead="violet" thing="backpack" flight={{ x: [0.12, 0.2], y: [-0.42, 0.66], turn: [34, -46] }} />
        <Numbers />
        <Passage to="violet" lead="coral" thing="pencil" writes />
        <YourWay />
        <Passage thing="trolley" rides flight={{ x: [-0.2, 1.6], y: [0, 0], turn: [0, 0], size: 0.52 }} />
        <Ahead />
    </main>
  );
}
