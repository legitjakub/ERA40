"use client";

import { useSyncExternalStore } from "react";
import { byParts as query } from "@/lib/motion/calm";

/*
 * Spec 044 · an upright phone or tablet: one swipe is one finished screen
 * (Jakub, 30. 12. 2026). Scenes that take several screens of scroll on a wide
 * screen take one here and go on by themselves, by a tap or sideways.
 */
const listen = (change: () => void) => {
  const media = matchMedia(query);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
};

export const useByParts = () => useSyncExternalStore(listen, () => matchMedia(query).matches, () => false);
