"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import {
  audienceOptions,
  contactPaths,
  mobilityOptions,
  validateContact,
  type ContactPath,
} from "@/lib/contacts/schema";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { field as ground } from "@/content/fields";
import { wipe } from "@/lib/wipe";
import { unpackJourney } from "@/lib/journey";
import { Letter, type LetterHandle, type LetterText } from "./Letter";
import s from "./JoinForm.module.css";

// Spec 028: every path stands on the one ground of the site.
const scenes: Record<ContactPath, string> = {
  pribeh: ground,
  vyjet: ground,
  organizace: ground,
};

/*
 * One form, three paths. The visitor says who they are and a letter writes
 * itself beside the fields. It folds and leaves along the Trasa only after
 * the server has accepted the record.
 */
type Values = Record<string, string | boolean>;
type Status = "idle" | "sending" | "sent" | "error";

const empty: Values = {
  name: "",
  email: "",
  from: "",
  to: "",
  year: "",
  mobility: "",
  story: "",
  audience: "",
  destination: "",
  organisation: "",
  role: "",
  phone: "",
  message: "",
  website: "",
  publishConsent: false,
  newsletter: false,
  privacyConsent: false,
};

const nextSteps: Record<ContactPath, string[]> = {
  // Blueprint v0.2 copy C7–C9: this preview stores records locally only
  // (lib/contacts/store.ts). It promises no reading, reply or deadline until
  // the publisher sets up a real process (Blueprint §13).
  pribeh: [
    "Příběh byl uložen v\u00a0tomto náhledu. Automaticky se nikam neodesílá.",
    "V\u00a0tomto náhledu se nic nezveřejňuje.",
  ],
  vyjet: [
    "Kontakt byl uložen v\u00a0tomto náhledu. Automaticky se nikam neodesílá.",
    "Souhlas můžeš kdykoli odvolat, viz Ochrana osobních údajů.",
  ],
  organizace: [
    "Zpráva byla uložena v\u00a0tomto náhledu. Automaticky se nikam neodesílá.",
  ],
};

// The same promise before sending, in the future tense (side panel).
const plannedSteps: Record<ContactPath, string[]> = {
  pribeh: [
    "Po odeslání se příběh uloží v\u00a0tomto náhledu. Automaticky se nikam neodesílá.",
    "V\u00a0tomto náhledu se nic nezveřejňuje.",
  ],
  vyjet: [
    "Po odeslání se kontakt uloží v\u00a0tomto náhledu. Automaticky se nikam neodesílá.",
    "Souhlas můžeš kdykoli odvolat, viz Ochrana osobních údajů.",
  ],
  organizace: [
    "Po odeslání se zpráva uloží v\u00a0tomto náhledu. Automaticky se nikam neodesílá.",
  ],
};

const doneTitle: Record<ContactPath, string> = {
  pribeh: "Děkujeme za příběh.",
  vyjet: "Děkujeme za kontakt.",
  organizace: "Děkujeme za zprávu.",
};

const text = (values: Values, key: string) => String(values[key] ?? "").trim();

function letterFor(path: ContactPath, values: Values): LetterText {
  const at = (key: string) => text(values, key);
  if (path === "pribeh")
    return { from: at("from"), to: at("to"), year: at("year"), body: at("story"), name: at("name"), ask: "Co z\u00a0cesty pokračuje dnes?" };
  if (path === "vyjet")
    return { from: "Česko", to: at("destination"), year: "2027", body: "Chci vyjet.", name: at("name"), ask: "" };
  return { from: "Česko", to: "Evropa", year: "2027", body: [at("organisation"), at("message")].filter(Boolean).join("\n"), name: at("name"), ask: "Co chystáš?" };
}

export function JoinForm() {
  const [path, setPath] = useState<ContactPath>("pribeh");
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const [sendError, setSendError] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const letter = useRef<LetterHandle>(null);
  const air = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const landed = useRef(false);
  const uid = useId();

  // Links such as /zapojte-se#pribeh preselect a path.
  useEffect(() => {
    const pick = () => {
      const hash = window.location.hash.slice(1);
      if (contactPaths.some((p) => p.id === hash)) {
        setPath(hash as ContactPath);
        setStatus((current) => (current === "sent" ? "idle" : current));
      }
    };
    // The towns written at the end of the homepage are already here.
    const unpack = () => {
      const journey = unpackJourney();
      if (journey) setValues((current) => ({ ...current, from: current.from || journey.from, to: current.to || journey.to }));
    };
    pick();
    unpack();
    window.addEventListener("hashchange", pick);
    return () => window.removeEventListener("hashchange", pick);
  }, []);

  useEffect(() => {
    const host = air.current!;
    wipe(host, status === "sent" ? ground : scenes[path], reduced || !landed.current);
    landed.current = true;
  }, [path, status === "sent", reduced]); // eslint-disable-line react-hooks/exhaustive-deps -- only the finished state changes the scene

  useEffect(() => {
    if (status !== "sent") return;
    const el = resultRef.current;
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [status]);

  const set = (key: string, value: string | boolean) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key])
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
  };

  const field = (key: string) => ({
    id: `${uid}-${key}`,
    name: key,
    value: String(values[key] ?? ""),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${uid}-${key}-error` : undefined,
    onChange: (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => set(key, e.target.value),
  });

  const error = (key: string) =>
    errors[key] ? (
      <span id={`${uid}-${key}-error`} className={s.error}>
        {errors[key]}
      </span>
    ) : null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    const payload = { ...values, path };
    const result = validateContact(payload);
    if (!result.ok) {
      setErrors(result.errors);
      const first = Object.keys(result.errors)[0];
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${first}"]`)
        ?.focus();
      return;
    }
    setStatus("sending");
    setSendError("");
    try {
      const response = await fetch("/api/kontakty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 422 && data.errors) {
        setErrors(data.errors);
        setStatus("idle");
        const first = Object.keys(data.errors)[0];
        formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        return;
      }
      if (!response.ok) {
        setSendError(response.status === 429
          ? "Za chvíli to prosím zkus znovu. Tvoje vyplněné údaje zůstávají tady."
          : "Odeslání se nepovedlo. Tvoje údaje zůstávají vyplněné, zkus to prosím znovu.");
        setStatus("error");
        return;
      }
    } catch {
      setSendError("Připojení se přerušilo. Tvoje údaje zůstávají vyplněné, zkus to prosím znovu.");
      setStatus("error");
      return;
    }
    // Accepted: only now may the letter leave.
    await letter.current?.send();
    setStatus("sent");
  }

  const landscape = <div ref={air} className={s.field} aria-hidden="true" />;
  if (status === "sent")
    return (
      <div className={s.join}>
        {landscape}
        <div className={s.done} ref={resultRef} tabIndex={-1} aria-live="polite">
          <h1 className={s.title}>{doneTitle[path]}</h1>
          <ul className={s.steps}>
            {nextSteps[path].map((step) => <li key={step}>{step}</li>)}
          </ul>
          <p className={s.doneLinks}>
            <Link href="/pribehy">Projít příběhy</Link>
            <button
              type="button"
              onClick={() => {
                setValues(empty);
                setStatus("idle");
              }}
            >
              Napsat další
            </button>
          </p>
        </div>
      </div>
    );

  return (
    <div className={s.join}>
      {landscape}
      <form id="zapojeni" ref={formRef} className={s.form} onSubmit={submit} noValidate aria-busy={status === "sending"}>
        <header className={s.top}>
          <h1 className={s.title}>Napiš, co z&nbsp;cesty pokračuje</h1>
          <p className={s.intro}>Dopis se skládá, zatímco píšeš.</p>
        </header>
        <fieldset className={s.paths} disabled={status === "sending"}>
          <legend className={s.legend}>Co je ti nejblíž?</legend>
          {contactPaths.map((option) => (
            <label
              key={option.id}
              id={option.id}
              className={s.path}
              data-active={path === option.id}
            >
              <input
                type="radio"
                name="path"
                value={option.id}
                checked={path === option.id}
                onChange={() => {
                  setPath(option.id);
                  history.replaceState(null, "", "#" + option.id);
                  setErrors({});
                  setStatus("idle");
                }}
              />
              <span className={s.pathLabel}>{option.label}</span>
            </label>
          ))}
          <p className={s.pathLead}>{contactPaths.find(({ id }) => id === path)!.lead}</p>
          {errors.path && <span className={s.error}>{errors.path}</span>}
        </fieldset>

          <fieldset className={s.fields} disabled={status === "sending"}>
            <legend className={s.legend}>
              {path === "pribeh"
                ? "Tvoje cesta"
                : path === "vyjet"
                  ? "Kam ti máme psát"
                  : "Tvoje škola nebo organizace"}
            </legend>

            {path === "organizace" && (
              <div className={s.row}>
                <div className={s.label}>
                  <label htmlFor={`${uid}-organisation`}>
                  Název školy nebo organizace</label>
                  <input {...field("organisation")} autoComplete="organization" required maxLength={200} />
                  {error("organisation")}
                </div>
                <div className={s.label}>
                  <label htmlFor={`${uid}-role`}>
                  Tvoje role <span className={s.optional}>nepovinné</span></label>
                  <input
                    {...field("role")}
                    autoComplete="organization-title"
                    placeholder="Třeba koordinátorka mobilit"
                  />
                </div>
              </div>
            )}

            <div className={s.row}>
              <div className={s.label}>
                <label htmlFor={`${uid}-name`}>
                Jméno</label>
                <input {...field("name")} autoComplete="name" required maxLength={120} />
                {error("name")}
              </div>
              <div className={s.label}>
                <label htmlFor={`${uid}-email`}>
                E-mail</label>
                <input
                  {...field("email")}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  maxLength={200}
                />
                {error("email")}
              </div>
            </div>

            {path === "pribeh" && (
              <>
                <div className={s.row}>
                  <div className={s.label}>
                    <label htmlFor={`${uid}-from`}>
                    Odkud <span className={s.optional}>město nebo škola</span></label>
                    <input {...field("from")} placeholder="Třeba Olomouc" maxLength={120} />
                  </div>
                  <div className={s.label}>
                    <label htmlFor={`${uid}-to`}>
                    Kam</label>
                    <input {...field("to")} placeholder="Třeba Valencie" required maxLength={120} />
                    {error("to")}
                  </div>
                </div>
                <div className={s.row}>
                  <div className={s.label}>
                    <label htmlFor={`${uid}-year`}>
                    Rok <span className={s.optional}>nepovinné</span></label>
                    <input
                      {...field("year")}
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="2019"
                    />
                    {error("year")}
                  </div>
                  <div className={s.label}>
                    <label htmlFor={`${uid}-mobility`}>
                    Typ pobytu <span className={s.optional}>nepovinné</span></label>
                    <select {...field("mobility")}>
                      <option value="">Vyber</option>
                      {mobilityOptions.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className={s.label}>
                  <label htmlFor={`${uid}-story`}>
                  Co ti z&nbsp;cesty zůstalo?</label>
                  <textarea
                    {...field("story")}
                    rows={7}
                    maxLength={6000}
                    required
                    placeholder="Okamžik, člověk, věta, kterou si pamatuješ. Pár řádků stačí."
                  />
                  <span className={s.counter} aria-hidden="true">
                    {String(values.story).length} / 6000
                  </span>
                  {error("story")}
                </div>
              </>
            )}

            {path === "vyjet" && (
              <div className={s.row}>
                <div className={s.label}>
                  <label htmlFor={`${uid}-audience`}>
                  Kdo jsi <span className={s.optional}>nepovinné</span></label>
                  <select {...field("audience")}>
                    <option value="">Vyber</option>
                    {audienceOptions.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </div>
                <div className={s.label}>
                  <label htmlFor={`${uid}-destination`}>
                  Kam by tě to táhlo?{" "}
                  <span className={s.optional}>nepovinné</span></label>
                  <input {...field("destination")} placeholder="Země, město nebo obor" />
                </div>
              </div>
            )}

            {path === "organizace" && (
              <>
                <div className={s.label}>
                  <label htmlFor={`${uid}-phone`}>
                  Telefon <span className={s.optional}>nepovinné</span></label>
                  <input {...field("phone")} type="tel" autoComplete="tel" />
                </div>
                <div className={s.label}>
                  <label htmlFor={`${uid}-message`}>
                  Co chystáš? <span className={s.optional}>nepovinné</span></label>
                  <textarea
                    {...field("message")}
                    rows={5}
                    maxLength={3000}
                    placeholder="Akce, setkání absolventů, výstava, projekt..."
                  />
                </div>
              </>
            )}

          </fieldset>

          <Letter ref={letter} text={letterFor(path, values)} waiting={path === "pribeh" && status === "idle" && !["from", "to", "year", "story", "name"].some((key) => text(values, key))} still={reduced} turn={path} />

          <fieldset className={s.send} disabled={status === "sending"}>
            <legend className="visually-hidden">Souhlasy a&nbsp;odeslání</legend>
            {/* Honeypot for bots, hidden from people and assistive tech. */}
            <div className={s.trap} aria-hidden="true">
              <label>
                Web
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  name="website"
                  value={String(values.website)}
                  onChange={(e) => set("website", e.target.value)}
                />
              </label>
            </div>

            {/* All consents together, after the letter: on a phone the letter used
                to split the publishing consent from the other two. */}
            <div className={s.consents}>
              {path === "pribeh" && (
                <label className={s.check}>
                  <input
                    type="checkbox"
                    name="publishConsent"
                    checked={Boolean(values.publishConsent)}
                    onChange={(e) => set("publishConsent", e.target.checked)}
                  />
                  <span>
                    Souhlasím se zveřejněním příběhu po redakční úpravě a&nbsp;mém schválení.
                  </span>
                </label>
              )}
              <label className={s.check}>
                <input
                  type="checkbox"
                  name="newsletter"
                  checked={Boolean(values.newsletter)}
                  onChange={(e) => set("newsletter", e.target.checked)}
                />
                <span>Chci dostávat novinky k&nbsp;40 letům Erasmu.</span>
              </label>
              <label className={s.check}>
                <input
                  type="checkbox"
                  name="privacyConsent"
                  required
                  checked={Boolean(values.privacyConsent)}
                  aria-invalid={errors.privacyConsent ? true : undefined}
                  aria-describedby={
                    errors.privacyConsent
                      ? `${uid}-privacyConsent-error`
                      : undefined
                  }
                  onChange={(e) => set("privacyConsent", e.target.checked)}
                />
                <span>
                  Souhlasím se zpracováním osobních údajů pro tento účel podle{" "}
                  <Link href="/ochrana-osobnich-udaju">
                    informací o&nbsp;ochraně údajů
                  </Link>
                  .
                </span>
              </label>
              {error("privacyConsent")}
            </div>

            <div className={s.submitRow}>
              <button
                type="submit"
                className={`${s.primary} pill`}
                disabled={status === "sending"}
              >
                {status === "sending" ? "Odesílám…" : "Odeslat"}
              </button>
              {status === "error" && (
                <p className={s.error} role="alert">
                  {sendError}
                </p>
              )}
            </div>
            <div className={s.prototype}>
              {plannedSteps[path].map((step) => <p key={step}>{step}</p>)}
            </div>
          </fieldset>
      </form>
    </div>
  );
}
