import { readFile, writeFile } from "node:fs/promises";
const media = JSON.parse(
  await readFile(new URL("../src/content/media.json", import.meta.url)),
);
await writeFile(
  new URL("../src/content/media-images.json", import.meta.url),
  JSON.stringify(
    media
      .filter((m) => m.kind === "image")
      .map(({ id, file, alt }) => ({ id, file, alt })),
    null,
    2,
  ) + "\n",
);
