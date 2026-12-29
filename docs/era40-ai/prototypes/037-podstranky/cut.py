#!/usr/bin/env python3
"""Masks from cut.swift -> clean cut-outs for public/media/cut (spec 037). cut.py <folder with masks> [name ...]
Scissors, not a glow: the soft edge of the mask is tightened and its colour comes from inside the figure."""
import os, pathlib, sys
import numpy as np
from PIL import Image, ImageFilter
media = pathlib.Path(__file__).parent / "../../../../web/public/media"
names = {"ph-charles-bridge": "karluv-most", "ph-lisbon-river": "u-reky", "ph-celebration": "oslava", "ph-workshop": "dilna", "ph-campus-group": "kampus", "ph-arms-up": "naruc", "ph-group": "schody",
         "ph-friends-wall": "zed", "ph-bridge-friends": "most", "ph-bay-backpack": "batoh", "ph-fountain": "kasna"}
(media / "cut").mkdir(exist_ok=True)
for source, name in names.items():
    if sys.argv[2:] and name not in sys.argv[2:]: continue
    mask = Image.open(f"{sys.argv[1]}/{source}.png").convert("RGBA").getchannel("A"); photo = Image.open(media / f"placeholders/{source}.jpg").convert("RGB")
    a = np.clip((np.array(mask).astype(float) / 255 - 0.55) / 0.35, 0, 1)
    if name == "karluv-most": # bits of bright sky stay on the spires: eat them from the edge inwards
        rgb = np.asarray(photo).astype(int); sky = (rgb.min(2) > 150) & (rgb.max(2) - rgb.min(2) < 70); sky[360:] = False; a[:132] = 0
        for _ in range(60):
            grown = np.asarray(Image.fromarray(((a < 0.5) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(3))) > 0
            a = np.where(grown & sky, 0, a)
    edge = Image.fromarray((a * 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    solid = Image.fromarray(((a > 0.98) * 255).astype("uint8")).filter(ImageFilter.MinFilter(5)); k = np.asarray(solid).astype(float)[..., None] / 255
    rgb = np.asarray(photo).astype(float); soft = ImageFilter.GaussianBlur(4)
    near = np.asarray(Image.fromarray((rgb * k).astype("uint8")).filter(soft)).astype(float); much = np.asarray(solid.filter(soft)).astype(float)[..., None] / 255
    colour = np.where(k > 0.5, rgb, np.where(much > 0.04, near / np.maximum(much, 0.04), rgb)).clip(0, 255).astype("uint8")
    out = Image.fromarray(colour).convert("RGBA"); out.putalpha(edge)
    out = out.crop(edge.point(lambda v: 255 if v > 20 else 0).getbbox()); out.thumbnail((1700, 1700), Image.LANCZOS)
    path = media / f"cut/{name}.webp"; out.save(path, quality=84, method=5, alpha_quality=90); print(name, out.size, os.path.getsize(path) // 1024, "kB")
