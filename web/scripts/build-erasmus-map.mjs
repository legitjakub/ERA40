/*
 * Spec 029 · the map of Erasmus countries on the homepage.
 *   npm pack world-atlas@2 && tar xzf world-atlas-2.*.tgz
 *   npm pack earcut@3 && tar xzf earcut-3.*.tgz
 *   node scripts/build-erasmus-map.mjs <package>/countries-50m.json <package>/countries-10m.json <earcut>/src/earcut.js
 * Natural Earth outlines (public domain), projected with the Lambert
 * azimuthal equal-area projection used for European statistics, simplified arc
 * by arc so neighbours keep one common border. Writes
 *   public/media/europe-countries.svg   one <path id> per country, drawn by <use>
 *   public/media/europe-mesh.json       the same outlines cut into triangles for the 3D relief
 *   src/content/europe-countries.json   where each country's name stands
 *   src/content/czechia-outline.json    the outline the dots fill
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [, , file50, file10, fileEarcut] = process.argv;
const { default: earcut } = await import(pathToFileURL(resolve(fileEarcut)));
const at = (path) => new URL(path, import.meta.url);

const RAD = Math.PI / 180, LAT0 = 52 * RAD, LON0 = 13 * RAD, UNIT = 5; // km per unit
export function project([lon, lat]) {
  const p = lat * RAD, l = lon * RAD - LON0;
  const k = Math.sqrt(2 / (1 + Math.sin(LAT0) * Math.sin(p) + Math.cos(LAT0) * Math.cos(p) * Math.cos(l)));
  return [(6371 * k * Math.cos(p) * Math.sin(l)) / UNIT, (-6371 * k * (Math.cos(LAT0) * Math.sin(p) - Math.sin(LAT0) * Math.cos(p) * Math.cos(l))) / UNIT];
}

/** Natural Earth name → our code. */
const members = {
  Belgium: "be", Denmark: "dk", Germany: "de", Greece: "gr", France: "fr", Ireland: "ie", Italy: "it", Netherlands: "nl",
  Portugal: "pt", Spain: "es", "United Kingdom": "gb", Luxembourg: "lu", Austria: "at", Finland: "fi", Iceland: "is",
  Norway: "no", Sweden: "se", Switzerland: "ch", Liechtenstein: "li", Cyprus: "cy", Czechia: "cz", Hungary: "hu", Poland: "pl",
  Romania: "ro", Slovakia: "sk", Bulgaria: "bg", Estonia: "ee", Latvia: "lv", Lithuania: "lt", Slovenia: "si", Malta: "mt",
  Turkey: "tr", Croatia: "hr", Macedonia: "mk", "North Macedonia": "mk", Serbia: "rs",
};
/** Names stand on the mainland, not on the centre of a box with islands. */
const anchor = {
  no: [9.2, 61.2], se: [15.2, 62.4], fi: [26.2, 62.8], gb: [-1.6, 52.9], fr: [2.4, 46.8], es: [-3.8, 40.2], pt: [-8.2, 39.6], it: [12.4, 43],
  gr: [22, 39.5], hr: [16.3, 45.5], tr: [34, 39], cz: [15.3, 49.8], de: [10.3, 51.2], pl: [19.3, 52.1], dk: [9.3, 56.1], is: [-18.6, 65], ie: [-8, 53.2],
};
const FRAME = { x0: -520, y0: -500, x1: 560, y1: 440 };

function reader(topology, tolerance) {
  const { scale, translate } = topology.transform;
  const arcs = topology.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => [(x += dx) * scale[0] + translate[0], (y += dy) * scale[1] + translate[1]]);
  });
  const drawn = arcs.map((arc) => simplify(arc.map(project), tolerance));
  const line = (index) => (index >= 0 ? drawn[index] : [...drawn[~index]].reverse());
  const raw = (index) => (index >= 0 ? arcs[index] : [...arcs[~index]].reverse());
  const join = (ring, pick) => ring.flatMap((index, i) => (i ? pick(index).slice(1) : pick(index)));
  return (geometry) =>
    (geometry.type === "Polygon" ? [geometry.arcs] : (geometry.arcs ?? [])).map((polygon) => ({ ll: join(polygon[0], raw), xy: polygon.map((ring) => join(ring, line)) }));
}
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = points[a], [bx, by] = points[b];
    const length = Math.hypot(bx - ax, by - ay);
    let far = 0, index = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = points[i];
      const d = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
      if (d > far) { far = d; index = i; }
    }
    if (far > tolerance) { keep[index] = 1; stack.push([a, index], [index, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * y; }, 0) / 2);
/** Russia and Africa run far out of the frame: cut to it (Sutherland–Hodgman). */
function clip(ring) {
  const sides = [[0, FRAME.x0, 1], [0, FRAME.x1, -1], [1, FRAME.y0, 1], [1, FRAME.y1, -1]];
  return sides.reduce((points, [axis, edge, sign]) => points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], inP = (p[axis] - edge) * sign >= 0, inQ = (q[axis] - edge) * sign >= 0;
    const t = (edge - p[axis]) / (q[axis] - p[axis]), cut = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    return inP ? (inQ ? [p] : [p, cut]) : inQ ? [cut] : [];
  }), ring);
}
const path = (rings) => rings.map((ring) => {
  let [x, y] = ring[0].map((v) => Math.round(v * 10));
  let d = `M${x / 10} ${y / 10}l`;
  for (const point of ring.slice(1)) {
    const u = Math.round(point[0] * 10), v = Math.round(point[1] * 10);
    if (u === x && v === y) continue;
    d += `${(u - x) / 10} ${(v - y) / 10} `;
    x = u; y = v;
  }
  return `${d.trim().replace(/ -/g, "-")}z`;
}).join("");

const world = JSON.parse(await readFile(file50));
const read = reader(world, 0.42);
/** Outlines in tenths of a unit, without repeated points, and their triangles. */
function mesh(polygons) {
  const rings = [], tris = [];
  let from = 0;
  for (const polygon of polygons) {
    const flat = [], holes = [];
    polygon.forEach((ring, r) => {
      const points = ring.map((p) => p.map((v) => Math.round(v * 10))).filter((p, i, all) => { const q = all[(i + 1) % all.length]; return p[0] !== q[0] || p[1] !== q[1]; });
      if (points.length < 3) return;
      // Outlines turn one way, holes the other, so every wall knows its outside.
      const turn = points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]; return sum + x * v - u * y; }, 0);
      if (turn > 0 === r > 0) points.reverse();
      if (r) holes.push(flat.length / 2);
      flat.push(...points.flat());
      rings.push(points.flat());
    });
    tris.push(...earcut(flat, holes).map((i) => i + from));
    from += flat.length / 2;
  }
  return { rings, tris };
}
const countries = {}, rest = [];
for (const geometry of world.objects.countries.geometries) {
  const code = members[geometry.properties.name];
  // Overseas parts, the Canaries, the Azores and Svalbard lie out of the picture.
  const parts = read(geometry).filter(({ ll }) => ll.some(([lon, lat]) => lon > -25 && lon < 47 && lat > 34.4 && lat < 72) && !(code && ll.some(([lon, lat]) => lat > 73 || (lat < 34 && lon < 20))));
  if (!parts.length) continue;
  if (!code) {
    if (geometry.properties.name === "Greenland") continue; // it would stand behind the chapter's title
    rest.push(...parts.map(({ xy }) => clip(xy[0])).filter((ring) => ring.length > 2 && area(ring) > 6));
    continue;
  }
  const largest = Math.max(...parts.map(({ xy }) => area(xy[0])));
  const kept = parts.filter(({ xy }) => area(xy[0]) > Math.min(7, largest * 0.5));
  const main = kept.reduce((a, b) => (area(a.xy[0]) > area(b.xy[0]) ? a : b)).xy[0];
  const box = [0, 1].map((k) => (Math.min(...main.map((p) => p[k])) + Math.max(...main.map((p) => p[k]))) / 2);
  countries[code] = { mesh: mesh(kept.map(({ xy }) => xy.filter((ring, i) => !i || area(ring) > 4))), d: path(kept.flatMap(({ xy }) => xy.filter((ring, i) => !i || area(ring) > 4))), at: (anchor[code] ? project(anchor[code]) : box).map((v) => Math.round(v)) };
}
const cities = Object.fromEntries(Object.entries({
  praha: [14.42, 50.08], rim: [12.5, 41.9], lisabon: [-9.14, 38.72], berlin: [13.4, 52.52], madrid: [-3.7, 40.42], bratislava: [17.11, 48.15], londyn: [-0.13, 51.51], pariz: [2.35, 48.86],
}).map(([name, place]) => [name, project(place).map((v) => Math.round(v * 10) / 10)]));
const order = Object.keys(countries).sort();
await writeFile(at("../public/media/europe-countries.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FRAME.x0} ${FRAME.y0} ${FRAME.x1 - FRAME.x0} ${FRAME.y1 - FRAME.y0}"><path id="rest" d="${path(rest)}"/>${order.map((code) => `<path id="${code}" d="${countries[code].d}"/>`).join("")}</svg>\n`);
await writeFile(at("../public/media/europe-mesh.json"), JSON.stringify({ rest: mesh(rest.map((ring) => [ring])), lands: Object.fromEntries(order.map((code) => [code, countries[code].mesh])) }) + "\n");
await writeFile(at("../src/content/europe-countries.json"), JSON.stringify({ names: Object.fromEntries(order.map((code) => [code, countries[code].at])), cities }) + "\n");

// Czechia alone, from the finest outline, as a 0–1000 wide ring for the dots.
const fine = JSON.parse(await readFile(file10));
const cz = reader(fine, 0.05)(fine.objects.countries.geometries.find((g) => g.properties.name === "Czechia"))[0].xy[0];
const xs = cz.map((p) => p[0]), ys = cz.map((p) => p[1]), left = Math.min(...xs), top = Math.min(...ys), k = 1000 / (Math.max(...xs) - left);
await writeFile(at("../src/content/czechia-outline.json"), JSON.stringify({ width: 1000, height: Math.round((Math.max(...ys) - top) * k), points: cz.flatMap(([x, y]) => [Math.round((x - left) * k), Math.round((y - top) * k)]) }) + "\n");
console.log(order.length, "countries", order.join(" "));
