"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react";
import { drawings } from "@/components/passage/drawings";
import { Fit } from "@/components/type/Fit";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { audienceOptions, contactPaths, mobilityOptions, onlyPath, STORY_MIN, validateContact, type ContactPath } from "@/lib/contacts/schema";
import { TOWN, unpackJourney } from "@/lib/journey";
import type { FitLine } from "@/lib/motion/fit";
import { openRoad } from "@/lib/motion/road";
import s from "./JoinRoad.module.css";

type Values = Record<string, string | boolean>;
type Status = "idle" | "sending" | "sent" | "error";
type Person = { src: string; w: number; h: number };

const empty: Values = {
  name: "", email: "", from: "", to: "", year: "", mobility: "", story: "", audience: "", destination: "",
  organisation: "", role: "", phone: "", message: "", website: "", publishConsent: false, newsletter: false, privacyConsent: false,
};
/** Every path has its colour, its title and the people who stand on it. */
const scenes: Record<ContactPath, { ground: string; title: string[]; people: Person }> = {
  pribeh: { ground: "violet", title: ["Co z cesty", "*pokračuje?*"], people: { src: "naruc", w: 1055, h: 894 } },
  vyjet: { ground: "teal", title: ["Kam by tě", "to *táhlo?*"], people: { src: "batoh", w: 619, h: 1608 } },
  organizace: { ground: "orange", title: ["Co", "*chystáš?*"], people: { src: "dilna", w: 1543, h: 1451 } },
};
// Blueprint v0.2 copy C7–C9: this preview stores records locally only
// (lib/contacts/store.ts). It promises no reading, reply or deadline until
// the publisher sets up a real process (Blueprint §13).
const nextSteps: Record<ContactPath, string[]> = {
  pribeh: ["Příběh je uložený v\u00a0tomto náhledu. Nikam se neposílá ani nezveřejňuje."],
  vyjet: ["Kontakt je uložený v\u00a0tomto náhledu. Nikam se neposílá.", "Souhlas můžeš kdykoli odvolat, viz Ochrana osobních údajů."],
  organizace: ["Zpráva je uložená v\u00a0tomto náhledu. Nikam se neposílá."],
};
const plannedSteps: Record<ContactPath, string[]> = {
  pribeh: ["Příběh se uloží jen v\u00a0tomto náhledu. Nikam se neposílá ani nezveřejňuje."],
  vyjet: ["Kontakt se uloží jen v\u00a0tomto náhledu a\u00a0nikam se neposílá. Souhlas můžeš kdykoli odvolat."],
  organizace: ["Zpráva se uloží jen v\u00a0tomto náhledu a\u00a0nikam se neposílá."],
};
const thanks: Record<ContactPath, string> = { pribeh: "za příběh.", vyjet: "za kontakt.", organizace: "za zprávu." };

/** A name as wide as the screen that you write yourself (the towns of the homepage, spec 035). */
function Wide({ text, hint, children }: { text: string; hint: string; children: React.ReactNode }) {
  const line = useRef<FitLine>(null) as RefObject<FitLine | null>, box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className={s.name} data-hint={text ? undefined : ""}>
      <Fit text={text || hint} h={19} cap lineRef={line} onChange={() => box.current?.style.setProperty("--caret", `${text && line.current ? Math.min(line.current.end + 4, line.current.width - 5).toFixed(0) : 0}px`)} />
      {children}
      <i className={s.caret} aria-hidden="true" />
    </div>
  );
}

/*
 * Spec 037 · the form of the end of the homepage goes on: the towns are
 * already written from edge to edge, the rest is written straight on the
 * colour and a pencil draws the line under it. Each of the three paths opens
 * its own colour as a road. The logic, the texts of the consents and the
 * record are those of the form before.
 */
export function JoinRoad() {
  const [path, setPath] = useState<ContactPath>("pribeh");
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [sendError, setSendError] = useState("");
  const form = useRef<HTMLFormElement>(null), result = useRef<HTMLHeadingElement>(null), air = useRef<HTMLDivElement>(null), landed = useRef(false);
  const reduced = usePrefersReducedMotion();
  const uid = useId();
  const sent = status === "sent", sending = status === "sending";
  const { ground: own, title, people } = scenes[path], ground = sent ? "sun" : own;

  /** A consent belongs to the path it was given on. */
  const choose = (next: ContactPath) => {
    setPath(next);
    setValues((current) => ({ ...current, publishConsent: false, privacyConsent: false }));
  };

  // Links such as /zapojte-se#pribeh preselect a path; the towns written at the end of the homepage are already here.
  useEffect(() => {
    const pick = () => {
      const hash = window.location.hash.slice(1);
      if (!contactPaths.some(({ id }) => id === hash)) return;
      choose(hash as ContactPath);
      setStatus((current) => (current === "sent" ? "idle" : current));
    };
    const journey = unpackJourney();
    if (journey) setValues((current) => ({ ...current, from: current.from || journey.from, to: current.to || journey.to }));
    pick();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);
  useEffect(() => {
    openRoad(air.current!, ground, reduced || !landed.current);
    landed.current = true;
  }, [ground, reduced]);
  useEffect(() => {
    if (!sent) return;
    scrollTo({ top: 0, behavior: "instant" });
    result.current?.focus({ preventScroll: true });
  }, [sent]);

  const set = (key: string, value: string | boolean) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => { const rest = { ...current }; delete rest[key]; return rest; });
  };
  const text = (key: string) => String(values[key] ?? "");
  const field = (key: string) => ({
    id: `${uid}-${key}`, name: key, value: text(key),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${uid}-${key}-error` : undefined,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(key, event.target.value),
  });
  const error = (key: string) => errors[key] && <span id={`${uid}-${key}-error`} className={s.error}>{errors[key]}</span>;
  const label = (key: string, words: string, note?: string) => <label htmlFor={`${uid}-${key}`}>{words}{note && <small> {note}</small>}</label>;
  /** One line on the colour; the pencil draws it as far as you have written. */
  const row = (key: string, words: string, note: string | undefined, control: React.ReactNode, full = 26) => (
    <div className={s.row} data-row={key} style={{ "--w": Math.min(1, text(key).length / full) } as CSSProperties}>
      {label(key, words, note)}
      <div className={s.write}>
        {control}
        <i className={s.ink} aria-hidden="true" />
        <span className={s.pencil} aria-hidden="true"><svg viewBox="0 0 200 200" dangerouslySetInnerHTML={{ __html: drawings.pencil }} /></span>
      </div>
      {error(key)}
    </div>
  );
  const wide = (key: string, words: string, hint: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, note?: string) => (
    <div className={s.town} data-town={key}>
      {label(key, words, note)}
      <Wide text={text(key)} hint={hint}><input {...field(key)} autoComplete="off" spellCheck={false} maxLength={TOWN} {...extra} /></Wide>
      {error(key)}
    </div>
  );
  const check = (key: string, words: React.ReactNode, required = false) => (
    <label className={s.check}>
      <input type="checkbox" name={key} required={required} checked={Boolean(values[key])} aria-invalid={errors[key] ? true : undefined} aria-describedby={errors[key] ? `${uid}-${key}-error` : undefined} onChange={(event) => set(key, event.target.checked)} />
      <span>{words}</span>
    </label>
  );
  /** The first field in the order of the page that needs a correction. */
  const point = (wrong: Record<string, string>) => [...form.current!.querySelectorAll<HTMLElement>("[name]")].find((element) => wrong[element.getAttribute("name")!])?.focus();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending) return;
    const payload = onlyPath(values, path), checked = validateContact(payload);
    if (!checked.ok) {
      setErrors(checked.errors);
      point(checked.errors);
      return;
    }
    setStatus("sending");
    setSendError("");
    try {
      const response = await fetch("/api/kontakty", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (response.status === 422 && data.errors) {
        setErrors(data.errors);
        setStatus("idle");
        requestAnimationFrame(() => point(data.errors));
        return;
      }
      if (!response.ok) {
        setSendError(response.status === 429 ? "Za chvíli to prosím zkus znovu. Tvoje vyplněné údaje zůstávají tady." : "Odeslání se nepovedlo. Tvoje údaje zůstávají vyplněné, zkus to prosím znovu.");
        setStatus("error");
        return;
      }
    } catch {
      setSendError("Připojení se přerušilo. Tvoje údaje zůstávají vyplněné, zkus to prosím znovu.");
      setStatus("error");
      return;
    }
    setStatus("sent");
  }

  return (
    <div className={s.join} data-ground={ground} data-head={ground}>
      <div ref={air} className={s.air} aria-hidden="true" />
      {sent ? (
        <section className={s.first} aria-live="polite">
          <h1 ref={result} tabIndex={-1} className="visually-hidden">Děkujeme {thanks[path]}</h1>
          <div className={s.thanks}><Fit text="Děkujeme" h={34} /><Fit text={thanks[path]} h={28} /></div>
          <Image className={s.party} src="/media/cut/oslava.webp" alt="" width={1573} height={1700} sizes="60vw" />
          <div className={s.done}>
            {nextSteps[path].map((step) => <p key={step}>{step}</p>)}
            <p className={s.actions}>
              <Link className="pill" href="/pribehy">Projít příběhy</Link>
              <button type="button" onClick={() => { setValues(empty); setStatus("idle"); }}>Napsat další</button>
            </p>
          </div>
        </section>
      ) : (
        <form id="zapojeni" ref={form} onSubmit={submit} noValidate aria-busy={sending}>
          <div className={s.first}>
            <h1 className="visually-hidden">Napiš, co z&nbsp;cesty pokračuje</h1>
            <div key={path} className={s.title}>{title.map((line, i) => <Fit key={line} text={line} h={title.length > 1 ? (i ? 33 : 31) : 58} />)}</div>
            <div key={people.src} className={s.people} data-who={people.src}><Image src={`/media/cut/${people.src}.webp`} alt="" width={people.w} height={people.h} sizes="(max-aspect-ratio: 5/6) 90vw, 50vw" priority /></div>
            <fieldset className={s.paths} disabled={sending}>
              <legend className="visually-hidden">Co je ti nejblíž?</legend>
              {contactPaths.map(({ id, label: words }) => (
                <label key={id} id={id} className={s.path} data-ground={path === id ? "ink" : scenes[id].ground} data-active={path === id}>
                  <input type="radio" name="path" value={id} checked={path === id} onChange={() => { choose(id); history.replaceState(null, "", "#" + id); setErrors({}); setStatus("idle"); }} />
                  <span>{words}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <fieldset className={s.fields} disabled={sending}>
            <legend className="visually-hidden">{path === "pribeh" ? "Tvoje cesta" : path === "vyjet" ? "Kam ti máme psát" : "Tvoje škola nebo organizace"}</legend>
            <p className={s.lead}>{contactPaths.find(({ id }) => id === path)!.lead}</p>
            {path === "pribeh" && (
              <>
                {wide("from", "Odkud", "Olomouc", {}, "město nebo škola, nepovinné")}
                {wide("to", "Kam", "Valencie", { required: true })}
                {row("story", "Co ti z\u00a0cesty zůstalo?", `aspoň ${STORY_MIN} znaků`, <textarea {...field("story")} rows={4} maxLength={6000} required placeholder="Okamžik, člověk, věta, kterou si pamatuješ. Pár řádků stačí." />, 160)}
              </>
            )}
            {path === "vyjet" && wide("destination", "Kam by tě to táhlo?", "Valencie", {}, "nepovinné")}
            {path === "organizace" && wide("organisation", "Název školy nebo organizace", "Škola", { autoComplete: "organization", required: true, maxLength: 200 })}
            <div className={s.pair}>
              {row("name", "Jméno", undefined, <input {...field("name")} autoComplete="name" required maxLength={120} />)}
              {row("email", "E-mail", undefined, <input {...field("email")} type="email" autoComplete="email" inputMode="email" required maxLength={200} />)}
            </div>
            {path === "pribeh" && (
              <div className={s.pair}>
                {row("year", "Rok", "nepovinné", <input {...field("year")} inputMode="numeric" maxLength={4} />, 4)}
                {row("mobility", "Typ pobytu", "nepovinné", <select {...field("mobility")}><option value="">Vyber</option>{mobilityOptions.map((option) => <option key={option}>{option}</option>)}</select>, 1)}
              </div>
            )}
            {path === "vyjet" && row("audience", "Kdo jsi", "nepovinné", <select {...field("audience")}><option value="">Vyber</option>{audienceOptions.map((option) => <option key={option}>{option}</option>)}</select>, 1)}
            {path === "organizace" && (
              <>
                {row("message", "Co chystáš?", "nepovinné", <textarea {...field("message")} rows={3} maxLength={3000} placeholder="Akce, setkání absolventů, výstava, projekt" />, 120)}
                <div className={s.pair}>
                  {row("role", "Tvoje role", "nepovinné", <input {...field("role")} autoComplete="organization-title" />)}
                  {row("phone", "Telefon", "nepovinné", <input {...field("phone")} type="tel" autoComplete="tel" />, 13)}
                </div>
              </>
            )}
          </fieldset>

          <fieldset className={s.send} disabled={sending}>
            <legend className="visually-hidden">Souhlasy a&nbsp;odeslání</legend>
            {/* Honeypot for bots, hidden from people and assistive tech. */}
            <div className={s.trap} aria-hidden="true"><label>Web<input tabIndex={-1} autoComplete="off" name="website" value={text("website")} onChange={(event) => set("website", event.target.value)} /></label></div>
            <div className={s.consents}>
              {path === "pribeh" && check("publishConsent", <>Souhlasím se zveřejněním příběhu po redakční úpravě a&nbsp;mém schválení.</>)}
              {check("newsletter", <>Chci dostávat novinky k&nbsp;40 letům Erasmu.</>)}
              {check("privacyConsent", <>Souhlasím se zpracováním osobních údajů pro tento účel podle <Link href="/ochrana-osobnich-udaju">informací o&nbsp;ochraně údajů</Link>.</>, true)}
              {error("privacyConsent")}
            </div>
            <div className={s.last}>
              <button type="submit" className="pill pill--yellow" disabled={sending}>{sending ? "Odesílám…" : "Odeslat"}</button>
              {status === "error" && <p className={s.error} role="alert">{sendError}</p>}
              {plannedSteps[path].map((step) => <p key={step}>{step}</p>)}
            </div>
          </fieldset>
        </form>
      )}
    </div>
  );
}
