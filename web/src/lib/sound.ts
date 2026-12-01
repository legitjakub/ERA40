"use client";

import { useSyncExternalStore } from "react";

/*
 * Real places, not synthetic tones: CC0 field recordings (content/sounds.json).
 * Sound stays off until the visitor turns it on. One place plays at a time
 * and places cross-fade, like walking from one room into another.
 */
export type SoundName = "dia" | "dia-dlouhe" | "potlesk";

const KEY = "era40-sound";
const EDGE = 0.25; // seconds repeated at both ends of every loop (seamless)
const listeners = new Set<() => void>();
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let enabled: boolean | undefined;
let context: AudioContext | undefined;
let master: GainNode;
let wanted: string | null = null;
let playing: { name: string; gain: GainNode; source: AudioBufferSourceNode } | undefined;

function read() {
  if (enabled === undefined) {
    try {
      enabled = localStorage.getItem(KEY) === "1";
    } catch {
      enabled = false;
    }
  }
  return enabled;
}

function load(name: string) {
  let buffer = buffers.get(name);
  if (!buffer) {
    buffer = fetch(`/media/sound/${name}.m4a`)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(response.status)))
      .then((data) => context!.decodeAudioData(data))
      .catch(() => {
        buffers.delete(name); // the next visit to this place tries again
        return null;
      });
    buffers.set(name, buffer);
  }
  return buffer;
}

async function change() {
  if (!context || !read()) return;
  const name = wanted;
  if (playing?.name === name) return;
  const buffer = name ? await load(name) : null;
  if (name !== wanted || playing?.name === name || !read()) return;
  const now = context.currentTime;
  if (playing) {
    playing.gain.gain.setTargetAtTime(0, now, 0.35);
    playing.source.stop(now + 2.5);
    playing = undefined;
  }
  if (!name || !buffer) return;
  const gain = context.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, now, 0.45);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = EDGE;
  source.loopEnd = buffer.duration - EDGE;
  source.connect(gain).connect(master);
  source.start(now, EDGE);
  playing = { name, gain, source };
}

function start() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
  }
  void context.resume();
  master.gain.setTargetAtTime(1, context.currentTime, 0.2);
  void change();
}

/** Where the visitor is now; `null` is silence. */
export function setPlace(name: string | null) {
  wanted = name;
  void change();
}

export async function playSound(name: SoundName) {
  if (!read() || context?.state !== "running") return;
  const asked = context.currentTime;
  const buffer = await load(name);
  // A click that arrives late is worse than none.
  if (!buffer || !read() || context.currentTime - asked > 0.4) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(master);
  source.start();
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* The choice then lasts for this visit only. */
  }
  if (on) start();
  else if (context) {
    master.gain.setTargetAtTime(0, context.currentTime, 0.12);
    playing?.source.stop(context.currentTime + 0.8);
    playing = undefined;
  }
  listeners.forEach((update) => update());
}

/** Waits for the first gesture, and goes quiet in a hidden tab. */
export function watchSound() {
  const wake = () => {
    if (read()) start();
  };
  const hide = () => {
    if (!context) return;
    if (document.hidden) void context.suspend();
    else if (read()) void context.resume();
  };
  addEventListener("pointerup", wake);
  addEventListener("keydown", wake);
  document.addEventListener("visibilitychange", hide);
  return () => {
    removeEventListener("pointerup", wake);
    removeEventListener("keydown", wake);
    document.removeEventListener("visibilitychange", hide);
  };
}

export function useSound() {
  return useSyncExternalStore(
    (update) => {
      listeners.add(update);
      return () => void listeners.delete(update);
    },
    read,
    () => false,
  );
}

/** For tests: what is really sounding. */
export const soundState = () => ({ wanted, playing: playing?.name ?? null, context: context?.state ?? null });
