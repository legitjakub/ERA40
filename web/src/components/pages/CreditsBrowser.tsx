"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import media from "@/content/media.json";
import sounds from "@/content/sounds.json";
import { stats } from "@/content/stats";
import { stories } from "@/content/stories";
import s from "./CreditsBrowser.module.css";

/*
 * Jakub 20. 12. 2026: the credits were one long list. Now each kind of source
 * shows what it is: the photographs as pictures, the sounds as something to
 * play, the data next to the figure it gave the site (spec 027).
 */

const photos = media.filter((m) => m.kind === "image");
const films = media.filter((m) => m.kind === "video");
const format = new Intl.NumberFormat("cs-CZ");

const tabs = [
  { id: "fotografie", label: "Fotografie", count: photos.length },
  { id: "filmy", label: "Filmy", count: films.length },
  { id: "zvuky", label: "Zvuky", count: sounds.length },
  { id: "data", label: "Data a\u00a0mapa" },
] as const;
type Tab = (typeof tabs)[number]["id"];

export function CreditsBrowser() {
  const [tab, setTab] = useState<Tab>("fotografie");
  const list = useRef<HTMLDivElement>(null);

  // A link like /credits#zvuky opens on that tab, also from this page.
  useEffect(() => {
    const follow = () => {
      const found = tabs.find((t) => t.id === location.hash.slice(1));
      if (found) setTab(found.id);
    };
    follow();
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  const open = (id: Tab, focus = false) => {
    setTab(id);
    history.replaceState(history.state, "", `#${id}`);
    if (focus) list.current?.querySelector<HTMLButtonElement>(`#tab-${id}`)?.focus();
  };

  const keys = (event: KeyboardEvent) => {
    const at = tabs.findIndex((t) => t.id === tab);
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    open(tabs[(next + tabs.length) % tabs.length].id, true);
  };

  return (
    <div className={`sheet ${s.browser}`}>
      <div ref={list} className={s.tabs} role="tablist" aria-label="Druh zdroje" onKeyDown={keys}>
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={s.tab}
            onClick={() => open(t.id)}
          >
            {t.label}
            {"count" in t && <span className={s.count}>{t.count}</span>}
          </button>
        ))}
      </div>

      <section id="panel-fotografie" role="tabpanel" aria-labelledby="tab-fotografie" hidden={tab !== "fotografie"} className={s.panel}>
        <Photos />
      </section>
      <section id="panel-filmy" role="tabpanel" aria-labelledby="tab-filmy" hidden={tab !== "filmy"} className={s.panel}>
        <p className={s.note}>
          Záběry ve filmech webu jsou z&nbsp;Pexels a&nbsp;Mixkit, upravené a&nbsp;zkrácené.
          Licence: <a href="https://www.pexels.com/license/">Pexels</a> a&nbsp;
          <a href="https://mixkit.co/license/#videoFree">Mixkit Free</a>.
        </p>
        <ul className={s.films}>
          {films.map((film) => (
            <li key={film.id}>
              <a href={film.sourceUrl}>{film.alt}</a>
              <span>{film.credit}</span>
            </li>
          ))}
        </ul>
      </section>
      <section id="panel-zvuky" role="tabpanel" aria-labelledby="tab-zvuky" hidden={tab !== "zvuky"} className={s.panel}>
        <Sounds active={tab === "zvuky"} />
      </section>
      <section id="panel-data" role="tabpanel" aria-labelledby="tab-data" hidden={tab !== "data"} className={s.panel}>
        <Data />
      </section>
    </div>
  );
}

/** A picture to look at, the rest as a contact sheet beside it. */
function Photos() {
  const [at, setAt] = useState(0);
  const photo = photos[at];
  return (
    <div className={s.photos}>
      <figure className={s.viewer}>
        <div className={s.frame}>
          <Image key={photo.id} src={photo.file} alt={photo.alt} fill sizes="(max-width: 899px) 100vw, 46vw" />
        </div>
        <figcaption aria-live="polite">
          <span className={s.alt}>{photo.alt}</span>
          <span className={s.credit}>
            {photo.credit}, {photo.license}. <a href={photo.sourceUrl}>Zdroj</a>
          </span>
        </figcaption>
      </figure>
      <ul className={s.sheet} aria-label="Všechny fotografie">
        {photos.map((item, i) => (
          <li key={item.id}>
            <button type="button" aria-pressed={i === at} aria-label={item.alt} onClick={() => setAt(i)}>
              <Image src={item.file} alt="" fill sizes="(max-width: 899px) 30vw, 10vw" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The places of the eight stories, as you hear them on the site. */
function Sounds({ active }: { active: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const toggle = (id: string) => {
    audio.current ??= new Audio();
    const player = audio.current;
    if (playing === id) {
      player.pause();
      setPlaying(null);
      return;
    }
    player.src = `/media/sound/${id}.m4a`;
    player.onended = () => setPlaying(null);
    player.play().then(
      () => setPlaying(id),
      () => setPlaying(null),
    );
  };

  // Leaving the tab or the page stops the sound.
  useEffect(() => {
    if (active) return;
    audio.current?.pause();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mirrors the paused player
    setPlaying(null);
  }, [active]);
  useEffect(() => () => audio.current?.pause(), []);

  return (
    <>
      <ul className={s.places}>
        {stories.map((story) => (
          <li key={story.id} data-playing={playing === story.id || undefined}>
            <div className={s.place}>
              <Image src={`/media/stories/${story.id}.jpg`} alt="" fill sizes="(max-width: 899px) 50vw, 22vw" />
              <button
                type="button"
                className={s.play}
                aria-pressed={playing === story.id}
                aria-label={`${playing === story.id ? "Zastavit" : "Přehrát"} zvuk: ${story.to}`}
                onClick={() => toggle(story.id)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {playing === story.id ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5l11 7-11 7z" />}
                </svg>
              </button>
            </div>
            <p>
              <strong>{story.to}</strong>
              <span>{story.name}</span>
            </p>
          </li>
        ))}
      </ul>
      <div className={s.sources}>
        <p className={s.note}>
          Nahrávky Josepha Sardina z&nbsp;BigSoundBank, licence <a href="https://bigsoundbank.com/licenses.html">CC0</a>.
          Pro web jsou zkrácené, hlasitostně vyrovnané a&nbsp;některé smíchané dohromady.
        </p>
        <ul className={s.films}>
          {sounds.map((sound) => (
            <li key={sound.url}>
              <a href={sound.url}>{sound.title}</a>
              <span>BigSoundBank</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** Each figure on the site next to where it comes from. */
function Data() {
  return (
    <div className={s.data}>
      <ul className={s.figures}>
        {stats.map((stat) => (
          <li key={stat.id}>
            {stat.prefix && <em>{stat.prefix}</em>}
            <strong>
              {format.format(stat.value)}
              {stat.suffix}
            </strong>
            <span>{stat.label}</span>
            <small>
              {stat.period}{" "}
              {stat.sources.map((source) => (
                <a key={source.url} href={source.url}>{source.label}</a>
              ))}
            </small>
          </li>
        ))}
      </ul>
      <figure className={s.map}>
        <Image src="/media/europe-land.svg" alt="Obrys Evropy, ze kterého je mapa webu" width={840} height={870} unoptimized />
        <figcaption>
          Mapa Evropy z&nbsp;dat <a href="https://www.naturalearthdata.com/about/terms-of-use/">Natural Earth</a>,
          ve veřejné doméně. Projekce equirectangular se standardní rovnoběžkou přibližně 52°.
        </figcaption>
      </figure>
    </div>
  );
}
