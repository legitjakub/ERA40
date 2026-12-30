import { countries, type CountryCode } from "@/content/erasmus-countries";
import { ems } from "@/lib/motion/fit";
import map from "@/content/europe-countries.json";
import s from "./Tale.module.css";

const SRC = "/media/europe-countries.svg", places = map.names as unknown as Record<CountryCode, [number, number]>;

/** Names of the small and the crowded countries stand beside them, in parts of the map. */
const shift: Partial<Record<CountryCode, [number, number]>> = { be: [-0.09, -0.015], nl: [-0.08, -0.03], pt: [0, 0.075], es: [0.02, -0.01], si: [0.06, 0.045], at: [0.02, 0], dk: [-0.02, -0.01], de: [0.05, 0.02] };

/** Europe as near as the countries of the story allow; they stand in colour under their names (a crowd of them shows only the first, which the story speaks about). */
export function TaleMap({ codes, on }: { codes: CountryCode[]; on: boolean }) {
  const xs = codes.map((code) => places[code][0]), ys = codes.map((code) => places[code][1]);
  const width = Math.max(Math.max(...xs) - Math.min(...xs) + 190, 300), height = Math.max(Math.max(...ys) - Math.min(...ys) + 210, 300), size = Math.max(width, height * 0.8);
  const box = [(Math.max(...xs) + Math.min(...xs) - width) / 2, (Math.max(...ys) + Math.min(...ys) - height) / 2, width, height];
  const name = (code: CountryCode) => countries.find((country) => country.code === code)?.name ?? "";
  return (
    <svg viewBox={box.map((n) => n.toFixed(0)).join(" ")} preserveAspectRatio="xMidYMax meet" role="img" aria-label={`Země příběhu: ${codes.map(name).join(", ")}`} data-on={on || undefined}>
      <use href={`${SRC}#rest`} />
      {countries.filter(({ code }) => !codes.includes(code)).map(({ code }) => <use key={code} href={`${SRC}#${code}`} />)}
      {codes.map((code, i) => <use key={code} className={s.land} href={`${SRC}#${code}`} style={{ transitionDelay: `${0.25 + i * 0.12}s` }} />)}
      {(codes.length > 7 ? codes.slice(0, 1) : codes).map((code, i) => {
        // The name stands on a tile in the colour of its country, so it reads also where the country is smaller than the word.
        const text = name(code), f = size * 0.047, w = ems(text, 96) * f + f * 0.7, x = places[code][0] + (shift[code]?.[0] ?? 0) * size, y = places[code][1] + (shift[code]?.[1] ?? 0) * size;
        return (
          <g key={code} className={s.place} style={{ transitionDelay: `${0.4 + i * 0.12}s` }}>
            <rect x={(x - w / 2).toFixed(1)} y={(y - f * 0.72).toFixed(1)} width={w.toFixed(1)} height={(f * 1.4).toFixed(1)} />
            <text x={x.toFixed(1)} y={y.toFixed(1)} fontSize={f.toFixed(1)}>{text}</text>
          </g>
        );
      })}
    </svg>
  );
}
