import { existsSync } from "node:fs";
import { join } from "node:path";
import { photoFile } from "../story-films";
import { stories } from "./index";

/** Runs at every build: a story with a mistake stops it and says which one and what is wrong. */
export function checkStories() {
  const wrong: string[] = [], seen = new Set<string>();
  for (const { id, film, sound, thing, turns } of stories) {
    const say = (what: string) => wrong.push(`${id}: ${what}`);
    const file = (path: string) => { if (!existsSync(join(process.cwd(), "public/media", path))) say(`chybí soubor public/media/${path}`); };
    const photo = (name: string) => file(photoFile(name).slice("/media/".length));
    if (seen.has(id)) say("stejné id má i jiný příběh");
    if (!/^[a-z0-9-]+$/.test(id)) say("id smí mít jen malá písmena bez háčků, číslice a pomlčku");
    seen.add(id);
    if (film.still) photo(film.still);
    else for (const end of [".mp4", "-s.mp4", ".jpg"]) file(`story-films/${id}${end}`);
    if (sound) file(`sound/${id}.m4a`);
    if (thing) photo(thing.photo[0]);
    if (turns.length < 2 || turns.length > 5) say(`má ${turns.length} vět, vejdou se dvě až pět`);
    turns.forEach(({ line, beside }, i) => {
      if (line.split("*").length !== 3) say(`věta ${i + 1} nemá právě jedno klíčové slovo mezi hvězdičkami`);
      if (("photo" in beside || "map" in beside) && (line.split("*")[1]?.length ?? 0) > 11) say(`klíčové slovo věty ${i + 1} má víc než 11 písmen a vedle fotky ani mapy se nevejde`);
      if ("photo" in beside) photo(beside.photo[0]);
      if ("film" in beside) for (const end of [".mp4", "-s.mp4", ".jpg", ...(beside.voice ? [".vtt"] : [])]) file(`${beside.film[0]}${end}`);
      if ("map" in beside && !beside.map.length) say(`věta ${i + 1} má mapu bez zemí`);
    });
  }
  if (!stories.some(({ thing }) => thing)) wrong.push("aspoň jeden příběh musí mít věc do kufru (thing), jinak je kufr na úvodu prázdný");
  if (wrong.length) throw new Error(`Příběhy v src/content/stories:\n${wrong.join("\n")}`);
}
