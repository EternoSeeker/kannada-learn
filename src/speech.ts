// Browser speech: Kannada voice out, recognition in, and plain recording as a backup.
import { settings } from './store';

// ---------- Voice out ----------
const synth: SpeechSynthesis | undefined = window.speechSynthesis;
let voices: SpeechSynthesisVoice[] = [];
const loadVoices = () => { voices = synth?.getVoices() ?? []; };
loadVoices();
synth?.addEventListener?.('voiceschanged', loadVoices);

const kannadaVoice = () => voices.find((v) => /^kn([-_]|$)/i.test(v.lang));

export type VoiceState = 'ready' | 'missing' | 'unknown';
export function voiceState(): VoiceState {
  if (!synth) return 'missing';
  if (!voices.length) { loadVoices(); }
  if (!voices.length) return 'unknown';
  return kannadaVoice() ? 'ready' : 'missing';
}

export function speak(text: string, slow = false): Promise<boolean> {
  return new Promise((resolve) => {
    if (!synth || voiceState() === 'missing') return resolve(false);
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'kn-IN';
    const v = kannadaVoice();
    if (v) u.voice = v;
    u.rate = slow ? 0.5 : settings.rate;
    let done = false;
    const finish = (ok: boolean) => { if (!done) { done = true; clearTimeout(limit); resolve(ok); } };
    const limit = setTimeout(() => finish(false), 15000);
    u.onend = () => finish(true);
    u.onerror = (e) => finish(e.error === 'canceled' || e.error === 'interrupted');
    synth.speak(u);
  });
}
export const hush = () => synth?.cancel();

// ---------- Recognition ----------
interface Alt { transcript: string }
interface RecResult { isFinal: boolean; length: number; [i: number]: Alt }
interface RecEvent { results: { length: number; [i: number]: RecResult } }
interface Recogniser {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: RecEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
const w = window as unknown as Record<string, (new () => Recogniser) | undefined>;
const Rec = w.SpeechRecognition ?? w.webkitSpeechRecognition;
export const canRecognise = () => !!Rec;

export type HearError = 'blocked' | 'silent' | 'offline' | 'no-mic' | 'no-kannada' | 'failed';
export type Heard = { guesses: string[] } | { error: HearError };
const ERRORS: Record<string, HearError> = {
  'not-allowed': 'blocked', 'service-not-allowed': 'blocked', 'no-speech': 'silent',
  network: 'offline', 'audio-capture': 'no-mic', 'language-not-supported': 'no-kannada',
};

/** Listens once. `stop` ends it early and keeps what was heard; `cancel` throws it away. */
export function listen(onPartial: (t: string) => void): { result: Promise<Heard>; stop(): void; cancel(): void } {
  if (!Rec) return { result: Promise.resolve({ error: 'failed' }), stop() {}, cancel() {} };
  hush();
  const r = new Rec();
  r.lang = 'kn-IN';
  r.interimResults = true;
  r.maxAlternatives = 5;
  r.continuous = false;
  let guesses: string[] = [];
  let error: HearError | undefined;
  let finish: (h: Heard) => void = () => {};
  const result = new Promise<Heard>((res) => { finish = res; });
  const limit = setTimeout(() => r.stop(), 9000);
  // Some browsers never send "end" if the service hangs.
  const giveUp = setTimeout(() => { r.abort(); finish({ error: 'failed' }); }, 14000);
  r.onresult = (e) => {
    // Join the parts, because a pause can split one phrase into several results.
    const first: string[] = [];
    let last: RecResult | undefined;
    for (let i = 0; i < e.results.length; i++) {
      const t = e.results[i][0].transcript.trim();
      // Android can repeat the growing phrase as separate results.
      if (first.length && t.startsWith(first[first.length - 1])) first[first.length - 1] = t;
      else if (t) first.push(t);
      last = e.results[i];
    }
    const whole = first.join(' ');
    guesses = whole ? [whole] : [];
    if (last && first.length === 1) {
      for (let k = 1; k < last.length; k++) { const t = last[k].transcript.trim(); if (t) guesses.push(t); }
    }
    onPartial(whole);
  };
  r.onerror = (e) => { error = ERRORS[e.error] ?? 'failed'; };
  r.onend = () => {
    clearTimeout(limit); clearTimeout(giveUp);
    finish(guesses.length ? { guesses } : { error: error ?? 'silent' });
  };
  try { r.start(); } catch { clearTimeout(limit); clearTimeout(giveUp); finish({ error: 'failed' }); }
  return { result, stop: () => r.stop(), cancel: () => { guesses = []; r.abort(); } };
}

// ---------- Recording ----------
export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window;

export async function record(): Promise<{ stop(): void; done: Promise<Blob> }> {
  hush();
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { chunks.push(e.data); };
  const done = new Promise<Blob>((res) => {
    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); res(new Blob(chunks, { type: rec.mimeType })); };
  });
  rec.start();
  const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
  setTimeout(stop, 8000);
  return { stop, done };
}

export function playBlob(blob: Blob): Promise<void> {
  return new Promise((res) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    const end = () => { URL.revokeObjectURL(url); res(); };
    a.onended = end; a.onerror = end;
    a.play().catch(end);
  });
}
