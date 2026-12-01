"use client";

import { useRouter } from "next/navigation";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { stories, storyKind, storyKinds, storyPhoto, type StoryKind } from "@/content/stories";
import { focalPosition, storyLooks, storyPhotoSizes } from "@/content/story-looks";
import { mountArchive } from "@/scenes/archiveScene";
import { SharedPhoto } from "./SharedPhoto";
import { storyJustLeft } from "./StoryDetailScene";
import s from "./SpatialArchive.module.css";

/** Loads the exact picture the story page will ask for (same sizes as there). */
function readyPhoto(src: string) {
  const { props } = getImageProps({ src, alt: "", fill: true, sizes: storyPhotoSizes });
  const image = new window.Image();
  image.sizes = props.sizes ?? "";
  image.srcset = props.srcSet ?? "";
  image.src = props.src;
  return image.decode().catch(() => {});
}

type Mode = "space" | "list";
type Kind = StoryKind | "all";

const items = stories.map((story) => ({
  ...storyLooks[story.id],
  photo: storyPhoto(story).file,
}));
const plural = (n: number) =>
  n === 1 ? "1 příběh" : n < 5 ? `${n} příběhy` : `${n} příběhů`;
const orderFor = (kind: Kind) =>
  stories.flatMap((story, i) => (kind === "all" || storyKind(story) === kind ? [i] : []));

/*
 * Spec 018/019. The list is the content: it is what renders without
 * JavaScript, without WebGL and with reduced motion. The spatial journey is
 * a second way through the same stories, and both end on the story's page.
 */
export function SpatialArchive() {
  const router = useRouter();
  const reduced = usePrefersReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const journey = useRef<HTMLElement>(null);
  const scene = useRef<ReturnType<typeof mountArchive>>(null);
  const pick = useRef<(item: number) => void>(() => {});
  const openLink = useRef<HTMLAnchorElement>(null);
  const [wanted, setWanted] = useState<Mode>("space");
  const [broken, setBroken] = useState(false);
  const [kind, setKind] = useState<Kind>("all");
  const [view, setView] = useState({ index: -1, readable: true });
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const canFly = !reduced && !broken;
  const mode: Mode = canFly ? wanted : "list";
  const order = useMemo(() => orderFor(kind), [kind]);
  const story = view.index >= 0 ? stories[order[Math.min(view.index, order.length - 1)]] : null;

  useEffect(() => {
    if (mode !== "space" || !stage.current || !journey.current) return;
    const back = storyJustLeft();
    const mounted = mountArchive({
      stage: stage.current,
      journey: journey.current,
      items,
      from: stories.findIndex(({ id }) => id === back),
      onView: (index, readable) =>
        // The words change only while they are hidden.
        setView((current) => ({ index: readable || index === current.index ? index : current.index, readable })),
      onPick: (item) => pick.current(item),
      onLost: () => setBroken(true),
    });
    if (!mounted) {
       
      setBroken(true);
      return;
    }
    scene.current = mounted;
    setKind("all");
    setLeaving(false);
    setPaused(false);
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development")
      Object.assign(window, { __archive: { ...mounted.debug, go: mounted.go, open: mounted.open } });
    return () => {
      mounted.destroy();
      scene.current = null;
    };
  }, [mode]);

  async function open(item: number) {
    setLeaving(true);
    const ready = readyPhoto(items[item].photo);
    const landed = await scene.current?.open(item);
    // A slow network may not hold the reader for long.
    await Promise.race([ready, new Promise((done) => setTimeout(done, 1200))]);
    if (landed !== false) router.push(`/pribehy/${stories[item].id}`);
  }
  useEffect(() => {
    pick.current = open;
  });
  function filter(next: Kind) {
    setKind(next);
    setView((current) => ({ ...current, readable: false }));
    scene.current?.show(orderFor(next));
  }

  const openingOn = view.index < 0 && view.readable && !leaving;
  const storyOn = view.index >= 0 && view.readable && !leaving;
  return (
    <div className={s.archive} data-mode={mode} data-leaving={leaving || undefined}>
      <section className={s.journey} ref={journey} aria-label="Archiv jako cesta">
        <div className={s.stage} ref={stage}>
          <div className={s.opening} data-on={openingOn} inert={!openingOn}>
            <h1>
              <span className={s.line}><span>Každá cesta</span></span>
              <span className={s.line}><span>pokračuje jinak.</span></span>
            </h1>
            <p className={s.lead}>40 let Erasmu+ a&nbsp;{plural(order.length)}, které žijí dál u&nbsp;dalších lidí.</p>
            <p className={s.note}>Příběhy jsou modelové. Současné fotografie doprovázejí jejich vyprávění.</p>
            <button
              type="button"
              className={s.primary}
              onClick={async () => {
                await scene.current?.go(1, 1.5);
                setTimeout(() => openLink.current?.focus({ preventScroll: true }), 400);
              }}
            >
              Vydat se na cestu
            </button>
          </div>
          <div className={s.story} data-on={storyOn} data-side={view.index % 2 ? "right" : "left"} inert={!storyOn}>
            {story && (
              <>
                <p className={s.route}>{story.from} → {story.to}, {story.year}</p>
                <h2>{story.name}</h2>
                <p className={s.quote}>„{story.quote}“</p>
                {/* A full prefetch: the photo must meet a page that is already there. */}
                <Link
                  ref={openLink}
                  prefetch
                  href={`/pribehy/${story.id}`}
                  className={s.primary}
                  aria-label={`Otevřít příběh: ${story.name}`}
                  onClick={(event: MouseEvent) => {
                    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    if (!leaving) void open(stories.indexOf(story));
                  }}
                >
                  Otevřít příběh
                </Link>
              </>
            )}
          </div>
          <p className={s.hint} data-off={view.index >= 0} aria-hidden="true">
            Posouvej nebo táhni myší.
          </p>
        </div>
      </section>

      <section className={s.list} aria-labelledby="archive-title">
        {mode === "list" ? <h1 id="archive-title">Každá cesta pokračuje jinak.</h1> : <h2 id="archive-title">Všechny příběhy</h2>}
        <p className={s.lead}>40 let Erasmu+ a&nbsp;{plural(order.length)}, které žijí dál u&nbsp;dalších lidí.</p>
        <p className={s.note}>Příběhy jsou modelové. Současné fotografie doprovázejí jejich vyprávění.</p>
        <ul>
          {order.map((i) => {
            const item = stories[i];
            const thumb = (
              <span className={s.thumb} data-shared-photo={item.id}>
                <Image
                  src={storyPhoto(item).file}
                  alt=""
                  fill
                  sizes="(min-width: 1100px) 30vw, (min-width: 700px) 46vw, 92vw"
                  style={{ objectPosition: focalPosition(storyLooks[item.id]) }}
                />
              </span>
            );
            // While the list is hidden, the flying photo is the only transition:
            // a second one from an invisible thumbnail would blank it.
            return (
              <li key={item.id}>
                <Link href={`/pribehy/${item.id}`}>
                  {mode === "list" ? <SharedPhoto id={item.id}>{thumb}</SharedPhoto> : thumb}
                  <span className={s.where}>{item.from} → {item.to}, {item.year}</span>
                  <strong>{item.name}</strong>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className={s.dock}>
        <nav className={s.stations} aria-label="Zastávky na cestě">
          <ol>
            {order.map((i, n) => (
              <li key={stories[i].id}>
                <button type="button" aria-current={n === view.index ? "step" : undefined} onClick={() => scene.current?.go(n + 1)}>
                  <span className="visually-hidden">{n + 1}. </span>
                  <span className={s.station}>{stories[i].to}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <button
          type="button"
          className={s.pause}
          aria-pressed={paused}
          onClick={() => {
            setPaused(!paused);
            scene.current?.pause(!paused);
          }}
        >
          {paused ? "Pustit vznášení" : "Zastavit vznášení"}
        </button>
        <label className={s.filter}>
          <span>Typ cesty</span>
          <select value={kind} disabled={leaving} onChange={(event) => filter(event.target.value as Kind)}>
            <option value="all">Všechny cesty</option>
            {storyKinds.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        {canFly && (
          <div className={s.modes} role="group" aria-label="Zobrazení archivu">
            {(["space", "list"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => {
                  if (mode === value) return;
                  scrollTo({ top: 0, behavior: "instant" });
                  setView({ index: -1, readable: true });
                  setWanted(value);
                }}
              >
                {value === "space" ? "Cesta" : "Seznam"}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="visually-hidden" role="status">{kind === "all" ? "" : `Zobrazeno: ${plural(order.length)}.`}</p>
    </div>
  );
}
