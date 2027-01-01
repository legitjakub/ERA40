"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type RefObject, type SyntheticEvent } from "react";
import { drawings } from "@/components/passage/drawings";
import { things } from "@/components/suitcase/things";
import { Field } from "@/components/ui/Field";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./Menu.module.css";
import bar from "./SiteNav.module.css";

type Place = { href: string; label: string; section?: string; ground: string; art: string; people: string; w: number; h: number; /** Her flowers end with the photograph: turned round, that edge is the edge of the screen. */ turned?: true };
/** The pages and the two homepage chapters no page repeats, each with the colour, the thing and the people it opens with. */
const places: Place[] = [
  { href: "/pribehy", label: "Příběhy", ground: "ink", art: things.dictionary.art, people: "zed", w: 1700, h: 911 },
  { href: "/40-let", label: "40 let v\u00a0pohybu", ground: "teal", art: drawings.backpack, people: "trojice", w: 1614, h: 1248 },
  { href: "/#mapa", label: "Mapa Evropy", section: "mapa", ground: "azure", art: drawings.globe, people: "kniha", w: 1287, h: 1700 },
  { href: "/#cisla", label: "Erasmus v\u00a0číslech", section: "cisla", ground: "sun", art: things.triangle.art, people: "tri", w: 1700, h: 1269 },
  { href: "/tvoje-era", label: "Jaký jsi Erasmák?", ground: "coral", art: things.key.art, people: "kavarna", w: 1033, h: 879 },
  { href: "/o-projektu", label: "O\u00a0výročí", ground: "orange", art: things.camera.art, people: "kvetiny", w: 1110, h: 1700, turned: true },
];
const share: Place = { href: "/zapojte-se", label: "Zapojit se", ground: "violet", art: drawings.pencil, people: "student", w: 1023, h: 1700 };
const all = [...places, share];
/** How long the menu stays once a place is chosen: until its colour covers the screen, or just until the names have left. */
const COVERED = 160, OPENING = 560, AWAY = 460;

/*
 * Spec 045 · the menu is a scene like the others. Under the pointer, a finger
 * or the focus a place opens its colour, its people jump up and its thing
 * leaps out behind the name. After a click the same colour goes on as the
 * page (RouteTransition reads data-lag).
 */
export function Menu({ dialog, open, home, at, pathname, jump, onClose }: {
  dialog: RefObject<HTMLDialogElement | null>; open: boolean; home: boolean; pathname: string;
  /** The homepage chapter on the screen. */
  at?: string;
  jump: (section: string) => void; onClose: () => void;
}) {
  const here = all.findIndex(({ href, section }) => (section ? home && at === section : pathname === href || pathname.startsWith(href + "/")));
  const [picked, setPicked] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [away, setAway] = useState(false);
  const [covered, setCovered] = useState(true);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reduced = usePrefersReducedMotion();
  const on = picked ?? here, one = all[on < 0 ? 1 : on];

  const pick = (k: number) => { clearTimeout(wait.current); if (k !== on) { setCovered(false); setPicked(k); } };
  const close = () => dialog.current?.close();
  const closed = () => { clearTimeout(wait.current); setPicked(null); setLeaving(false); setAway(false); setCovered(true); onClose(); };
  useEffect(() => () => clearTimeout(wait.current), []);

  /** Which place an event belongs to. */
  const of = (event: SyntheticEvent) => all.findIndex(({ href }) => (event.target as Element).closest<HTMLElement>("[data-place]")?.dataset.place === href);
  // A pointer on its way to another name does not change the colour of every one it crosses.
  const over = (event: PointerEvent) => {
    const k = of(event);
    if (event.pointerType !== "mouse") return;
    clearTimeout(wait.current);
    if (k >= 0) wait.current = setTimeout(() => pick(k), 60);
  };
  const touch = (event: SyntheticEvent) => { const k = of(event); if (k >= 0) pick(k); };
  const click = (event: MouseEvent<HTMLElement>) => {
    const k = of(event), place = all[k];
    if (!place || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    clearTimeout(wait.current);
    const chapter = home ? place.section : undefined;
    // Neither the router nor Lenis takes a chapter of this page; Safari drops a smooth scroll that starts while a dialog closes.
    if (chapter) { event.preventDefault(); event.stopPropagation(); }
    if (chapter && reduced) jump(chapter);
    if (reduced || pathname === place.href) { close(); return; }
    // A chapter is set behind the colour, then the menu goes on to the left and uncovers it.
    const go = () => {
      if (!chapter) { close(); return; }
      jump(chapter);
      setAway(true);
      wait.current = setTimeout(close, AWAY);
    };
    setLeaving(true);
    wait.current = setTimeout(go, covered && k === on ? COVERED : OPENING);
  };
  const link = (place: Place, k: number) => ({
    href: place.section && home ? "#" + place.section : place.href,
    "data-place": place.href,
    "data-name": place.label,
    "data-ground": place.ground,
    "data-on": on === k || undefined,
    "aria-current": here === k ? (place.section ? "location" as const : "page" as const) : undefined,
  });

  return (
    <dialog id="chapter-menu" ref={dialog} className={s.dialog} aria-labelledby="index-title" data-lenis-prevent data-lag={covered ? COVERED : OPENING} data-leaving={leaving || undefined} data-away={away || undefined} onClose={closed}>
      <Field ground={one.ground} at={78} duration={OPENING} onSettled={() => setCovered(true)} />
      <div className={s.inner} data-ground={one.ground}>
        <div className={s.top}>
          <h2 id="index-title" className={`${bar.lockup} ${s.title}`}>
            <span className={bar.wordmark} aria-hidden="true" />
            <span className={bar.forty} aria-hidden="true"><span className={bar.fortyNumber}>40</span><span className={bar.fortyMeta}>let</span></span>
            <span className="visually-hidden">Erasmus+ · 40 let · menu</span>
          </h2>
          <button className={s.close} onClick={close} aria-label="Zavřít menu">
            <span>Zavřít</span><span className={s.cross} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Menu" className={s.panel} tabIndex={-1} autoFocus onPointerOver={over} onPointerDown={touch} onFocus={touch} onClickCapture={click}>
          <ul className={s.places}>
            {places.map((place, k) => (
              <li key={place.href} style={{ "--k": k } as CSSProperties}>
                <Link {...link(place, k)}>
                  <span className={s.name}><u aria-hidden="true" />{place.label}</span>
                  <svg viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={{ __html: place.art }} />
                </Link>
              </li>
            ))}
          </ul>
          <Link {...link(share, places.length)} className={`pill pill--yellow ${s.share}`}>{share.label}</Link>
        </nav>
        {open && (
          <div className={s.people} aria-hidden="true">
            {all.map(({ people, w, h, label, turned }) => (
              <Image key={people} src={`/media/cut/${people}.webp`} alt="" width={w} height={h} loading="eager" sizes="(max-aspect-ratio: 5/6) 100vw, 40vw" data-on={people === one.people || undefined} data-turned={turned} data-beside={label.length > 15 || undefined} />
            ))}
          </div>
        )}
        {/* The strips of Safari take the colour of the menu (SiteNav.module.css). */}
        <i className={bar.edge} /><i className={`${bar.edge} ${s.under}`} />
      </div>
    </dialog>
  );
}
