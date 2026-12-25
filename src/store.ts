// Progress, favourites and settings, kept on this device.
import type { Meaning } from './dictionary';

interface Card { box: number; due: number; best: number }
/** A favourite keeps its meanings, so that it can be read with no network. */
export interface Favourite { kn: string; en: string; meanings?: Meaning[] }
interface Saved {
  cards: Record<string, Card>;
  done: string[];
  words: Favourite[];
  days: Record<string, number>;
  settings: { rate: number; roman: boolean };
}
const KEY = 'maatu';
const fresh = (): Saved => ({ cards: {}, done: [], words: [], days: {}, settings: { rate: 0.85, roman: true } });

function load(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved>;
    const f = fresh();
    return { ...f, ...s, settings: { ...f.settings, ...s.settings } };
  } catch { return fresh(); }
}
let data = load();
export const settings = data.settings;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ } }

const MIN = 60_000, DAY = 86_400_000;
const WAIT = [10 * MIN, DAY, 2 * DAY, 4 * DAY, 9 * DAY, 21 * DAY, 60 * DAY];

/** Right answers push a phrase further into the future; wrong ones bring it back soon. */
export function grade(id: string, ok: boolean) {
  const c = data.cards[id] ?? { box: 0, due: 0, best: 0 };
  c.box = ok ? Math.min(c.box + 1, WAIT.length - 1) : Math.max(0, c.box - 2);
  c.due = Date.now() + WAIT[ok ? c.box : 0];
  data.cards[id] = c;
  save();
}
export function spoke(id: string, score: number) {
  const c = data.cards[id];
  if (c) c.best = Math.max(c.best, score);
  const d = dayKey(new Date());
  data.days[d] = (data.days[d] ?? 0) + 1;
  save();
}
export const known = (id: string) => id in data.cards;
export const knownCount = () => Object.keys(data.cards).length;
export const due = () =>
  Object.entries(data.cards).filter(([, c]) => c.due <= Date.now()).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);

export const favourites = () => data.words;
export const isFavourite = (kn: string) => data.words.some((w) => w.kn === kn);
export function toggleFavourite(word: Favourite) {
  if (isFavourite(word.kn)) data.words = data.words.filter((w) => w.kn !== word.kn);
  else {
    data.words = [word, ...data.words];
    // Ask the browser not to clear this when the phone runs low on space.
    void navigator.storage?.persist?.().catch(() => {});
  }
  save();
}

export const finishLesson = (key: string) => { if (!data.done.includes(key)) data.done.push(key); save(); };
export const isDone = (key: string) => data.done.includes(key);

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export const spokenToday = () => data.days[dayKey(new Date())] ?? 0;
export function streak(): number {
  const d = new Date();
  if (!data.days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (data.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function reset() {
  const keep = data.settings;
  data = { ...fresh(), settings: keep, words: data.words };
  save();
}
