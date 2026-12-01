import { LAYERS, PAPER, cut, types, type TypeId } from "@/content/erasmus-types";

const W = 1080;
const H = 1350;

function canvas() {
  const el = document.createElement("canvas");
  el.width = W;
  el.height = H;
  return [el, el.getContext("2d")!] as const;
}

/** The result as a die-cut sticker: a PNG with a transparent background. */
export async function drawSticker(id: TypeId): Promise<File> {
  const type = types[id];
  const family = getComputedStyle(document.body).fontFamily.split(",")[0];
  const [art, c] = canvas();
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1024" viewBox="0 0 600 640">${PAPER}${LAYERS.map((layer) => cut(type[layer])).join("")}</svg>`;
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    c.drawImage(image, 60, 40, 960, 1024);
  } finally {
    URL.revokeObjectURL(url);
  }
  await document.fonts.load(`600 100px ${family}`, type.name + type.tag);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.translate(W / 2, 1104);
  c.rotate(-0.045);
  const fit = (text: string, weight: number, size: number, width: number, spacing: string) => {
    c.letterSpacing = spacing;
    for (c.font = `${weight} ${size}px ${family}`; c.measureText(text).width > width; size -= 2)
      c.font = `${weight} ${size}px ${family}`;
    return c.measureText(text).width;
  };
  const name = fit(type.name, 600, 120, 800, "-5px") + 100;
  c.fillStyle = "#004494";
  c.fillRect(-name / 2, -80, name, 160);
  c.fillStyle = "#fff";
  c.fillText(type.name, 0, 6);
  const tag = fit(type.tag, 600, 38, 860, "-0.5px") + 60;
  c.fillStyle = "#ffed00";
  c.fillRect(-tag / 2, 74, tag, 82);
  c.fillStyle = "#0b1b33";
  c.fillText(type.tag, 0, 117);

  // A white edge all round, like a printed die-cut sticker. Soft shadows are
  // made opaque first, so the edge is solid rather than grey.
  const [solid, s] = canvas();
  for (let i = 0; i < 6; i++) s.drawImage(art, 0, 0);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = "#fff";
  s.fillRect(0, 0, W, H);
  const [out, o] = canvas();
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2;
    o.drawImage(solid, Math.cos(angle) * 15, Math.sin(angle) * 15);
  }
  o.drawImage(art, 0, 0);
  const blob = await new Promise<Blob | null>((done) => out.toBlob(done, "image/png"));
  if (!blob) throw new Error("PNG");
  return new File([blob], `erasmak-${id}.png`, { type: "image/png" });
}
