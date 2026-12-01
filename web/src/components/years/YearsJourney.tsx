"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import media from "@/content/media-images.json";
import { milestones } from "@/content/milestones";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { mountYears } from "@/scenes/yearsScene";
import s from "./YearsJourney.module.css";

const photo = (id: string) => `/media/placeholders/${id}.jpg`;
const years = milestones.map((milestone) => ({
  ...milestone,
  label: milestone.endYear ? `${milestone.year}–${milestone.endYear}` : String(milestone.year),
  photo: media.find(({ id }) => id === milestone.mediaId)!,
}));
const people = [
  "friends-wall", "golden-street", "fountain", "balcony", "lookout", "pottery", "arms-up", "prague-sunset",
  "study-group", "lisbon-walk", "hills", "painting-class", "golden-wall", "coffee-talk", "bay-backpack",
  "studio", "campus-group", "prague-roofs", "group", "friends-evening", "youth", "workshop",
].map((name) => photo(`ph-${name}`));

export function YearsJourney() {
  const reduced = usePrefersReducedMotion();
  const time = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const opening = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLElement>(null);
  const scene = useRef<ReturnType<typeof mountYears>>(null);
  const [view, setView] = useState({ index: -1, readable: true });
  const [asked, setAsked] = useState("");
  const year = view.index >= 0 ? years[view.index] : null;

  useEffect(() => {
    if (reduced) return;
    const mounted = mountYears({
      time: time.current!,
      stage: stage.current!,
      host: host.current!,
      air: air.current!,
      opening: opening.current!,
      foot: foot.current!,
      start: years[0].year,
      milestones: years.map(({ year: value, photo: { file } }) => ({ year: value, photo: file })),
      people,
      onView: (index, readable) => setView({ index, readable }),
    });
    scene.current = mounted;
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development")
      Object.assign(window, { __time: mounted.debug });
    return () => {
      mounted.destroy();
      scene.current = null;
    };
  }, [reduced]);

  const openingOn = view.index < 0 && view.readable;
  return (
    <section ref={time} className={s.time} aria-labelledby="years-title">
      <div ref={stage} className={s.stage}>
        <div ref={air} className="landscape" aria-hidden="true" />
        <div ref={host} className={s.sheets} aria-hidden="true" />
        <div ref={opening} className={s.opening} data-on={openingOn} inert={!reduced && !openingOn}>
          <h1 id="years-title"><span className={s.forty}>40 </span>let<br />v&nbsp;pohybu</h1>
          <p className={s.lead}>Erasmus vznikl v&nbsp;roce 1987. Česko je u&nbsp;toho od roku 1998.</p>
          <button type="button" className={s.primary} onClick={() => scene.current?.go(1)}>Listovat roky</button>
        </div>
        <article className={s.moment} data-on={Boolean(year) && view.readable} inert={!year || !view.readable}>
          {year && (
            <>
              <p className={s.year} data-long={Boolean(year.endYear) || undefined}>{year.label}</p>
              <h2>{year.title}</h2>
              <p>{year.text}</p>
              <p className={s.note}>
                Zdroj: <a href={year.source.url}>{year.source.label}</a>. Fotografie je současná a&nbsp;ilustrační.
              </p>
            </>
          )}
        </article>
        <nav ref={foot} className={s.stops} aria-label="Milníky">
          <ol>
            {years.map(({ year: value, label, title, text }, i) => (
              <li key={value} data-past={i < view.index || undefined}>
                <button
                  type="button"
                  aria-label={`${label}, ${title}`}
                  aria-current={i === view.index ? "step" : undefined}
                  onClick={() => {
                    scene.current?.go(i + 1);
                    setAsked(`${label}. ${title}. ${text}`);
                  }}
                >
                  {value}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <p className="visually-hidden" role="status">{asked}</p>
        {/* Without motion or scripts the years are an ordinary list. */}
        <ol className={s.list}>
          {years.map(({ year: value, label, title, text, source, photo: image }) => (
            <li key={value}>
              <span className={s.listPhoto}>
                <Image src={image.file} alt="" fill sizes="(min-width: 1024px) 300px, 90vw" />
              </span>
              <div>
                <p className={s.year}>{label}</p>
                <h2>{title}</h2>
                <p>{text}</p>
                <p className={s.note}>
                  Zdroj: <a href={source.url}>{source.label}</a>. Fotografie je současná a&nbsp;ilustrační.
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
