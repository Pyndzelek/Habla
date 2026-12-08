"use client";

import { useSyncExternalStore } from "react";
import type { Strictness } from "./grade";
import { STORAGE_KEY } from "./theme-script";
import { newState, schedule, type CardState, type Rating } from "./srs";
import type { Direction, DirectionSetting } from "./types";

export type Theme = "light" | "dark" | "system";

export interface Settings {
  /** The learner's own language: English (default, for sharing) or Polish. */
  native: "en" | "pl";
  theme: Theme;
  direction: DirectionSetting;
  shuffle: boolean;
  starredOnly: boolean;
  strictness: Strictness;
  autoSpeak: boolean;
  sounds: boolean;
  dailyGoal: number;
  /** Learn mode: start new words with multiple choice before typing. */
  learnWithChoices: boolean;
  /** After a wrong typed answer, copy the correct one before moving on. */
  retypeMistakes: boolean;
  /** Type native-language (Polish / English) answers instead of revealing & self-grading them. */
  typePolish: boolean;
  roundSize: number;
}

export interface ProgressState {
  version: 1;
  cards: Record<string, CardState>;
  stars: Record<string, true>;
  /** "YYYY-MM-DD" → answers given that day */
  daily: Record<string, number>;
  matchBest: Record<string, number>;
  /** Conjugation mode, keyed by verb id. */
  verbs: Record<string, VerbStat>;
  verbRecords: { marathon: number; sprint: number };
  exam: ExamProgress;
  /** Exam crash course (/crash): finished steps and the exam's date & time. */
  crash: CrashProgress;
  settings: Settings;
}

export interface CrashProgress {
  done: Record<string, true>;
  /** "YYYY-MM-DDTHH:mm" (local), from a datetime-local input. */
  examAt: string;
}

export interface ExamProgress {
  /** Per section: best practice round (0–1), rounds played. */
  sections: Record<string, { best: number; plays: number; last: string }>;
  /** `section:item` keys answered wrong last time. */
  missed: Record<string, true>;
  mockBest: number;
  mocks: { date: string; score: number }[];
}

export interface VerbStat {
  /** Best result so far, 0–3 stars. */
  stars: number;
  plays: number;
  /** Mistakes per person (yo … ellos), accumulated. */
  misses: number[];
  /** "YYYY-MM-DD" of the last full table. */
  last: string;
}

export const DEFAULT_SETTINGS: Settings = {
  native: "en",
  theme: "light",
  direction: "es-pl",
  shuffle: true,
  starredOnly: false,
  strictness: "normal",
  autoSpeak: true,
  sounds: true,
  dailyGoal: 40,
  learnWithChoices: true,
  retypeMistakes: true,
  typePolish: false,
  roundSize: 7,
};

const KEY = STORAGE_KEY;

function empty(): ProgressState {
  return {
    version: 1,
    cards: {},
    stars: {},
    daily: {},
    matchBest: {},
    verbs: {},
    verbRecords: { marathon: 0, sprint: 0 },
    exam: { sections: {}, missed: {}, mockBest: 0, mocks: [] },
    crash: { done: {}, examAt: "" },
    settings: { ...DEFAULT_SETTINGS },
  };
}

const SERVER_SNAPSHOT = empty();
let state: ProgressState | null = null;
const listeners = new Set<() => void>();

function load(): ProgressState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProgressState;
      state = { ...empty(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } };
      return state;
    }
  } catch {
    // corrupt or unavailable storage — start fresh
  }
  state = empty();
  return state;
}

function commit(next: ProgressState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full / private mode: keep in memory
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useProgress(): ProgressState {
  return useSyncExternalStore(subscribe, load, () => SERVER_SNAPSHOT);
}

export function useSettings(): Settings {
  return useProgress().settings;
}

/** True once the client store has been read (avoids flashing "0 learned" before hydration). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export function getProgress(): ProgressState {
  return load();
}

// --- keys --------------------------------------------------------------------

export const cardKey = (slug: string, cardId: string, dir: Direction) => `${slug}:${cardId}:${dir}`;
export const starKey = (slug: string, cardId: string) => `${slug}:${cardId}`;

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// --- mutations ---------------------------------------------------------------

export function updateSettings(patch: Partial<Settings>) {
  const s = load();
  commit({ ...s, settings: { ...s.settings, ...patch } });
}

export function toggleStar(slug: string, cardId: string) {
  const s = load();
  const k = starKey(slug, cardId);
  const stars = { ...s.stars };
  if (stars[k]) delete stars[k];
  else stars[k] = true;
  commit({ ...s, stars });
}

/** Record an answer: updates spaced-repetition schedule and today's activity. */
export function recordReview(slug: string, cardId: string, dir: Direction, rating: Rating) {
  const s = load();
  const k = cardKey(slug, cardId, dir);
  const t = todayKey();
  commit({
    ...s,
    cards: { ...s.cards, [k]: schedule(s.cards[k], rating) },
    daily: { ...s.daily, [t]: (s.daily[t] ?? 0) + 1 },
  });
}

/** Bump only the activity counter (e.g. a repeat attempt inside a round). */
export function recordActivity() {
  const s = load();
  const t = todayKey();
  commit({ ...s, daily: { ...s.daily, [t]: (s.daily[t] ?? 0) + 1 } });
}

export function setLearnLevel(slug: string, cardId: string, dir: Direction, level: 0 | 1 | 2) {
  const s = load();
  const k = cardKey(slug, cardId, dir);
  const prev = s.cards[k] ?? newState();
  commit({ ...s, cards: { ...s.cards, [k]: { ...prev, learn: level } } });
}

export function resetSet(slug: string) {
  const s = load();
  const cards = Object.fromEntries(Object.entries(s.cards).filter(([k]) => !k.startsWith(`${slug}:`)));
  commit({ ...s, cards });
}

export function recordMatchTime(slug: string, ms: number): boolean {
  const s = load();
  const prev = s.matchBest[slug];
  if (prev && prev <= ms) return false;
  commit({ ...s, matchBest: { ...s.matchBest, [slug]: ms } });
  return true;
}

/** A full conjugation table was finished. `missed` = person indices answered wrong (or hinted). */
export function recordVerbRound(id: string, stars: number, missed: number[]) {
  const s = load();
  const prev = s.verbs[id] ?? { stars: 0, plays: 0, misses: [0, 0, 0, 0, 0, 0], last: "" };
  const misses = prev.misses.map((n, i) => n + (missed.includes(i) ? 1 : 0));
  commit({
    ...s,
    verbs: { ...s.verbs, [id]: { stars: Math.max(prev.stars, stars), plays: prev.plays + 1, misses, last: todayKey() } },
  });
}

/** Save a Maratón / Contrarreloj score; returns true when it beats the previous best. */
export function recordVerbRecord(kind: "marathon" | "sprint", score: number): boolean {
  const s = load();
  const records = s.verbRecords;
  if (score <= records[kind]) return false;
  commit({ ...s, verbRecords: { ...records, [kind]: score } });
  return true;
}

// --- exam practice ---------------------------------------------------------------

export const examKey = (section: string, item: string) => `${section}:${item}`;

function applyMissed(missed: Record<string, true>, results: { key: string; ok: boolean }[]) {
  const next = { ...missed };
  for (const r of results) {
    if (r.ok) delete next[r.key];
    else next[r.key] = true;
  }
  return next;
}

/** A practice round of one section finished. `score` is 0–1. Returns true for a new best. */
export function recordExamRound(section: string, score: number, results: { key: string; ok: boolean }[]): boolean {
  const s = load();
  const exam = s.exam ?? empty().exam;
  const prev = exam.sections[section];
  const isBest = !prev || score > prev.best;
  const t = todayKey();
  commit({
    ...s,
    daily: { ...s.daily, [t]: (s.daily[t] ?? 0) + results.length },
    exam: {
      ...exam,
      sections: { ...exam.sections, [section]: { best: Math.max(prev?.best ?? 0, score), plays: (prev?.plays ?? 0) + 1, last: t } },
      missed: applyMissed(exam.missed, results),
    },
  });
  return isBest && score > 0;
}

/** A full mock exam finished, `score` out of 80. Returns true for a new best. */
export function recordMock(score: number, results: { key: string; ok: boolean }[]): boolean {
  const s = load();
  const exam = s.exam ?? empty().exam;
  const t = todayKey();
  commit({
    ...s,
    daily: { ...s.daily, [t]: (s.daily[t] ?? 0) + results.length },
    exam: {
      ...exam,
      mockBest: Math.max(exam.mockBest, score),
      mocks: [...exam.mocks, { date: t, score }].slice(-20),
      missed: applyMissed(exam.missed, results),
    },
  });
  return score > exam.mockBest;
}

export function toggleCrashStep(id: string) {
  const s = load();
  const done = { ...s.crash.done };
  if (done[id]) delete done[id];
  else done[id] = true;
  commit({ ...s, crash: { ...s.crash, done } });
}

export function setCrashExamAt(examAt: string) {
  const s = load();
  commit({ ...s, crash: { ...s.crash, examAt } });
}

export function exportProgress(): string {
  return JSON.stringify(load(), null, 2);
}

export function importProgress(json: string) {
  const parsed = JSON.parse(json) as ProgressState;
  if (parsed?.version !== 1 || typeof parsed.cards !== "object") throw new Error("Not a Habla backup file");
  commit({ ...empty(), ...parsed, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } });
}

export function resetAll() {
  commit({ ...empty(), settings: load().settings });
}

// --- derived -----------------------------------------------------------------

export function streak(daily: Record<string, number>, now = new Date()): number {
  let n = 0;
  const d = new Date(now);
  if (!daily[todayKey(d)]) d.setDate(d.getDate() - 1); // today not started yet doesn't break the streak
  while (daily[todayKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Put a card's schedule back to an earlier snapshot (used by flashcard undo). */
export function restoreCardState(key: string, prev: CardState | undefined) {
  const s = load();
  const cards = { ...s.cards };
  if (prev) cards[key] = prev;
  else delete cards[key];
  const t = todayKey();
  commit({ ...s, cards, daily: { ...s.daily, [t]: Math.max(0, (s.daily[t] ?? 0) - 1) } });
}
