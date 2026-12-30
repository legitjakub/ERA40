"use client";

import { useSyncExternalStore } from "react";

/*
 * Real places, not synthetic tones: every story has one short scene mixed from
 * public domain field recordings (docs/MEDIA-CREDITS.md), and it opens with the
 * sound that says where we are. Sound stays off until the visitor turns it on.
 * One place plays at a time and places cross-fade, like walking from one room
 * into another.
 */

const KEY = "era40-sound";
const EDGE = 0.25; // seconds repeated at both ends of every loop (seamless)
const listeners = new Set<() => void>();
const buffers = new Map<string, Promise<AudioBuffer | null>>();
let enabled: boolean | undefined;
let context: AudioContext | undefined;
/** The loudest recording reaches 1.4 dB over the top; at this level none of them breaks up. */
const FULL = 0.8;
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
  master.gain.setTargetAtTime(FULL, context.currentTime, 0.2);
  void change();
}

/** Where the visitor is now; `null` is silence. */
export function setPlace(name: string | null) {
  if (wanted === name) return;
  wanted = name;
  void change();
  listeners.forEach((update) => update());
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

const listen = (update: () => void) => {
  listeners.add(update);
  return () => void listeners.delete(update);
};

export function useSound() {
  return useSyncExternalStore(listen, read, () => false);
}

/** Is there anything to hear where the visitor is now? */
export function useSoundHere() {
  return useSyncExternalStore(listen, () => wanted !== null, () => false);
}

/** For tests: what is really sounding. */
export const soundState = () => ({ wanted, playing: playing?.name ?? null, context: context?.state ?? null });
