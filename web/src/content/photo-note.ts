import media from "./media-images.json";

/** What a milestone photograph honestly is: a dated archive picture, or a
 * present-day illustration. */
export function photoNote(id: string) {
  const photo = media.find((item) => item.id === id);
  if (id.startsWith("ar-") && photo) return `${photo.alt}. Dobová fotografie.`;
  return "Fotografie je současná a ilustrační.";
}
