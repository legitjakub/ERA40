import type { Story } from "@/content/types";
import { EUROPE_VIEWBOX, project, routeArc } from "@/lib/geo/europe";
import s from "./RouteMap.module.css";

/** Czechia is blue on the map, so its city names start beyond the border. */
const CZECH = { west: project([12.05, 50])[0], east: project([18.9, 50])[0], north: project([15, 51.1])[1], south: project([15, 48.5])[1] };

/**
 * One journey on the Natural Earth map. The viewBox only frames the route;
 * the rest of Europe runs past it to the edges of the section.
 */
export function RouteMap({ story }: { story: Story }) {
  const a = project(story.coords.from);
  const b = project(story.coords.to);
  // Names stand outside the route, so a wide route needs room on both sides.
  const dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]);
  const size = Math.max(dx * 2, dx + 190, dy + 150);
  const x = (a[0] + b[0] - size) / 2;
  const y = (a[1] + b[1] - size) / 2;
  const k = size / 600; // keeps strokes and labels a constant size
  return (
    <figure className={s.map}>
      <svg viewBox={`${x} ${y} ${size} ${size}`} role="img" aria-label={`Trasa ${story.from} – ${story.to}`}>
        <image className={s.land} href="/media/europe-land-home.svg" width={EUROPE_VIEWBOX.width} height={EUROPE_VIEWBOX.height} />
        <path className={s.route} data-route-draw d={routeArc(a, b)} pathLength={1} style={{ strokeWidth: 3 * k }} />
        {([[a, story.from, "from"], [b, story.to, "to"]] as const).map(([[px, py], name, role]) => {
          const czech = px > CZECH.west && px < CZECH.east && py > CZECH.north && py < CZECH.south;
          // Away from the other end; a Czech name goes to the nearer border.
          const right = czech ? px > (CZECH.west + CZECH.east) / 2 : role === "from" ? a[0] >= b[0] : b[0] > a[0];
          const edge = !czech ? px : right ? CZECH.east - 8 * k : CZECH.west + 8 * k;
          return (
            <g key={role} className={s.stop} data-role={role}>
              <circle cx={px} cy={py} r={8 * k} style={{ strokeWidth: 3 * k }} />
              <text x={edge + (right ? 18 : -18) * k} y={py + 10 * k} textAnchor={right ? "start" : "end"} style={{ fontSize: 30 * k }}>
                {name}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>Mapový podklad Natural Earth</figcaption>
    </figure>
  );
}
