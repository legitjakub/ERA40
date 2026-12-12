import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { fields } from "@/content/fields";
import { participationPeriod, participationSource, sectorBreakdown, stats } from "@/content/stats";
import { getStory, storyPhoto } from "@/content/stories";
import { Wrapped } from "./Wrapped";
import s from "./HomeWrapped.module.css";
import w from "./Wrapped.module.css";

const stat = (id: string) => stats.find((item) => item.id === id)!;
const format = (n: number) => new Intl.NumberFormat("cs-CZ").format(n).replace(/\s/g, " ");
// Shares with a Czech decimal comma (43,4 %); the % sign stays a separate, non-breaking unit.
const share = new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 1 });
// Model stories and what came home with them (spec 009 wording, unchanged).
const returns = [
  { id: "ucitelka", reach: "Dostává se to k jejím žákům." },
  { id: "praha-in", reach: "Dostává se to k novým zahraničním studentům." },
  { id: "kariera", reach: "Dostává se to ke kolegům v jeho týmu." },
].map(({ id, reach }) => ({ story: getStory(id)!, reach }));
const total = sectorBreakdown.reduce((sum, sector) => sum + sector.value, 0);
const bandColour = [fields.sky, "#ffffff", fields.coral, fields.sun, fields.mint];

/** Words that rise out of their line one after another. */
function Lines({ lines, className }: { lines: string[]; className?: string }) {
  return (
    <p className={className ?? w.big}>
      {lines.map((line, k) => (
        <span key={k} className={w.line} style={{ "--k": k } as CSSProperties}><span>{line}</span></span>
      ))}
    </p>
  );
}

/** An odometer: each digit rolls from 0 to its own value as the scene arrives. */
function Count({ value }: { value: number }) {
  return (
    <span className={s.count}>
      <span className="visually-hidden">{format(value)}</span>
      {format(value).split("").map((ch, k) =>
        /\d/.test(ch) ? (
          <span key={k} className={s.digit} style={{ "--d": +ch } as CSSProperties} aria-hidden="true">
            <span>{"0123456789".split("").map((n) => <span key={n}>{n}</span>)}</span>
          </span>
        ) : (
          <span key={k} className={s.gap} aria-hidden="true"> </span>
        ),
      )}
    </span>
  );
}

const source = (
  <p className={w.source}>{participationPeriod} Zdroj: <a href={participationSource.url}>{participationSource.label}</a>.</p>
);

/* Spec 024 · chapter 06: the stay ends, the experience does not. */
export function ReturnWrapped() {
  return (
    <Wrapped
      id="tehdy-ted"
      chapter="06"
      label="Návrat"
      title="Co se vrací domů"
      scenes={[
        { field: fields.coral, body: <><Lines lines={["Pobyt", "skončil."]} /><Lines className={`${w.big} ${s.answer}`} lines={["Zkušenost", "ne."]} /></> },
        {
          field: fields.sun,
          body: (
            <>
              <Lines className={s.ask} lines={["Komu se to vrátilo?"]} />
              <ol className={s.cards}>
                {returns.map(({ story, reach }, k) => (
                  <li key={story.id} style={{ "--k": k } as CSSProperties}>
                    <Link href={`/pribehy/${story.id}`}>
                      <span className={s.photo}><Image src={storyPhoto(story).file} alt="" fill sizes="(max-width: 767px) 70vw, 26vw" /></span>
                      <span className={s.who}>{story.name}, {story.to}</span>
                      <strong>{reach}</strong>
                    </Link>
                  </li>
                ))}
              </ol>
              <p className={w.source}>Modelové příběhy, ilustrační záběry.</p>
            </>
          ),
        },
      ]}
    />
  );
}

/* Spec 024 · chapter 07: forty years in four numbers. */
export function NumbersWrapped({ id = "cisla", chapter = "07", label = "Rozvětvení", title = "Erasmus v číslech" }: { id?: string; chapter?: string; label?: string; title?: string }) {
  const satisfaction = stat("satisfaction"), incoming = stat("incoming-cz"), budget = stat("budget-2026");
  return (
    <Wrapped
      id={id}
      chapter={chapter}
      label={label}
      title={title}
      // Sky after Návrat's sun, so the two chapters meet at a cut, not one yellow.
      scenes={[
        {
          field: fields.sky,
          body: (
            <>
              <p className={`${w.big} ${s.counter}`}><Count value={stat("outgoing-cz").value} /></p>
              <Lines className={w.say} lines={["lidí z Česka vyjelo s Erasmem."]} />
              {source}
            </>
          ),
        },
        {
          field: fields.mint,
          body: (
            <>
              <Lines className={s.ask} lines={["Kdo všechno jel?"]} />
              <ul className={s.bands}>
                {sectorBreakdown.map((sector, k) => (
                  <li key={sector.id} style={{ "--v": sector.value / total, "--k": k, "--c": bandColour[k] } as CSSProperties}>
                    <span>{sector.label}</span>
                    <b>{format(sector.value)} <small>{share.format(Math.round((sector.value / total) * 1000) / 10)}&nbsp;%</small></b>
                  </li>
                ))}
              </ul>
              {source}
            </>
          ),
        },
        {
          field: fields.sun,
          body: (
            <>
              <p className={`${w.big} ${s.fill}`} style={{ "--fill": satisfaction.value / 100 } as CSSProperties}>{satisfaction.value}&nbsp;%</p>
              <Lines className={w.say} lines={["účastníků říká, že jim výjezd", "přidal ke spokojenosti se životem."]} />
              <p className={w.source}>{satisfaction.period} Zdroj: <a href={satisfaction.sources[0].url}>{satisfaction.sources[0].label}</a>.</p>
            </>
          ),
        },
        {
          field: fields.coral,
          body: (
            <div className={s.pair}>
              <div>
                <p className={s.small}>{incoming.prefix}</p>
                <p className={`${w.big} ${s.half}`}>{format(incoming.value)}</p>
                <p className={w.say}>lidí přijelo do Česka.</p>
              </div>
              <div>
                <p className={s.small}>{budget.prefix}</p>
                <p className={`${w.big} ${s.half}`}>{budget.value}&nbsp;mil.&nbsp;€</p>
                <p className={w.say}>má Česko na Erasmus+ pro rok 2026.</p>
              </div>
              <p className={w.source}>
                {incoming.period} Zdroj: <a href={participationSource.url}>{participationSource.label}</a>. Rozpočet: <a href={budget.sources[0].url}>{budget.sources[0].label}</a>.
              </p>
            </div>
          ),
        },
      ]}
    />
  );
}
