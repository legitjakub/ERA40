// Shared motion tokens — spec in docs/DESIGN.md §4. Do not invent one-off eases.
export const EASE = {
  out: "power3.out",
  inOut: "power2.inOut",
  expo: "expo.out",
} as const;
export const DUR = { xs: 0.3, s: 0.6, m: 0.9, l: 1.4 } as const;
