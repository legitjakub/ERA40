/*
 * Hands a running film from the story windows to the story page: the last
 * frame and its time. The page shows that frame until its own film plays,
 * so nothing blinks or jumps back to the start.
 */
let film: { id: string; time: number; frame: HTMLCanvasElement; at: number } | undefined;

export function leaveFilm(id: string, video: HTMLVideoElement) {
  if (!video.videoWidth) return;
  const frame = document.createElement("canvas");
  frame.width = video.videoWidth;
  frame.height = video.videoHeight;
  frame.getContext("2d")?.drawImage(video, 0, 0);
  film = { id, time: video.currentTime, frame, at: performance.now() };
}

export function takeFilm(id: string) {
  const taken = film?.id === id && performance.now() - film.at < 5000 ? film : undefined;
  film = undefined;
  return taken;
}
