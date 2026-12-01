"use client";

import { useSyncExternalStore } from "react";

/*
 * Every sound is synthesised here: no recordings, no downloads, no licences.
 * Sound is off until the visitor turns it on. The choice is remembered, but
 * browsers only allow audio after a first click, tap or key press.
 */
export type SoundName = "flip" | "tick" | "whoosh" | "land" | "deal" | "fold";

const KEY = "era40-sound";
const listeners = new Set<() => void>();
let enabled: boolean | undefined;
let context: AudioContext | undefined;
let master: GainNode;
let noise: AudioBuffer;
let place: { stop: () => void } | undefined;
let chord = 0;
let lastTick = 0;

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

function start() {
  if (!context) {
    context = new AudioContext();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -16;
    limiter.ratio.value = 8;
    master = context.createGain();
    master.gain.value = 0;
    master.connect(limiter).connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  void context.resume();
  master.gain.setTargetAtTime(0.75, context.currentTime, 0.25);
  if (!place) place = ambience(context, chord);
}

/* Filtered noise is the paper and the air. */
function paper(from: number, to: number, seconds: number, level: number, delay = 0, q = 0.8) {
  if (!context) return;
  const t = context.currentTime + delay;
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  filter.frequency.exponentialRampToValueAtTime(to, t + seconds);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + seconds * 0.28);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(t, Math.random(), seconds + 0.05);
}
function tone(frequency: number, seconds: number, level: number, delay = 0) {
  if (!context) return;
  const t = context.currentTime + delay;
  const oscillator = context.createOscillator();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  oscillator.connect(gain).connect(master);
  oscillator.start(t);
  oscillator.stop(t + seconds + 0.05);
}

const CHORDS = [
  [146.83, 220, 277.18, 329.63],
  [130.81, 196, 246.94, 329.63],
  [174.61, 220, 261.63, 392],
  [110, 164.81, 246.94, 277.18],
];
/* A quiet place: slow air and one soft chord. */
function ambience(audio: AudioContext, index: number) {
  const out = audio.createGain();
  out.gain.value = 0;
  out.gain.setTargetAtTime(1, audio.currentTime, 2);
  out.connect(master);
  const air = audio.createBufferSource();
  air.buffer = noise;
  air.loop = true;
  const low = audio.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 420;
  const airLevel = audio.createGain();
  airLevel.gain.value = 0.035;
  air.connect(low).connect(airLevel).connect(out);
  air.start();
  const sources: AudioScheduledSourceNode[] = [air];
  CHORDS[index % CHORDS.length].forEach((frequency, i) => {
    const voice = audio.createOscillator();
    voice.type = i ? "sine" : "triangle";
    voice.frequency.value = frequency;
    voice.detune.value = (i - 1.5) * 4;
    const level = audio.createGain();
    level.gain.value = 0.012;
    const swell = audio.createOscillator();
    swell.frequency.value = 0.045 + i * 0.017;
    const depth = audio.createGain();
    depth.gain.value = 0.008;
    swell.connect(depth).connect(level.gain);
    voice.connect(level).connect(out);
    voice.start();
    swell.start();
    sources.push(voice, swell);
  });
  return {
    stop() {
      out.gain.setTargetAtTime(0, audio.currentTime, 0.7);
      sources.forEach((source) => source.stop(audio.currentTime + 4));
    },
  };
}

export function playSound(name: SoundName) {
  if (!read() || !context || context.state !== "running") return;
  if (name === "tick") {
    if (performance.now() - lastTick < 90) return;
    lastTick = performance.now();
    paper(2600, 3600, 0.05, 0.05, 0, 2);
  } else if (name === "flip") {
    paper(900, 4200, 0.2, 0.16);
    paper(3200, 1400, 0.12, 0.07, 0.13);
  } else if (name === "deal") {
    for (let i = 0; i < 5; i++) paper(1200, 3800, 0.13, 0.1, i * 0.075);
  } else if (name === "fold") {
    paper(700, 2600, 0.26, 0.17);
    paper(1800, 900, 0.1, 0.12, 0.24, 1.6);
  } else if (name === "whoosh") {
    paper(260, 1500, 0.95, 0.2, 0, 0.6);
  } else {
    paper(1500, 500, 0.14, 0.14);
    [0, 2, 3].forEach((n, i) => tone(CHORDS[chord][n] * 2, 1.3, 0.05, 0.04 + i * 0.07));
  }
}

/** Each part of the site has its own quiet chord. */
export function setSoundPlace(index: number) {
  const next = index % CHORDS.length;
  if (next === chord) return;
  chord = next;
  if (!place || !context) return;
  place.stop();
  place = ambience(context, chord);
}

export function setSound(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* The choice then lasts for this visit only. */
  }
  if (on) {
    start();
    playSound("land");
  } else if (context) {
    master.gain.setTargetAtTime(0, context.currentTime, 0.12);
    place?.stop();
    place = undefined;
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
