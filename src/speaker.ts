// The heart of the app: a phrase in syllables, with listen, say, and marked feedback.
import { h, icon } from './dom';
import { judge, ipa, syllables, isClear, NEAR, type Result, type TipKind, type Mark } from './kannada';
import { canRecognise, canRecord, listen, playBlob, record, speak, type HearError } from './speech';
import { settings, spoke } from './store';

export function tiles(kn: string): HTMLElement {
  const words = syllables(kn);
  const n = words.flat().length;
  const line = h('p', { class: `tiles ${n > 12 ? 'tiles-s' : n > 6 ? 'tiles-m' : ''}` },
    h('span', { class: 'sr', lang: 'kn' }, kn),
    ...words.map((word) => h('span', { class: 'word', 'aria-hidden': 'true' },
      ...word.map((s) => h('span', { class: 'syl' },
        h('b', { lang: 'kn' }, s.text), settings.roman && h('i', { lang: 'kn-Latn' }, s.iast))))));
  return h('div', null, line, settings.roman && h('p', { class: 'ipa', lang: 'kn-fonipa' }, ipa(kn)));
}

const TIPS: Record<TipKind, (syl: string) => string> = {
  curl: (s) => `Curl your tongue back to the roof of your mouth in ${s}.`,
  flat: (s) => `Keep your tongue flat against your top teeth in ${s}.`,
  long: (s) => `Hold the vowel longer in ${s}.`,
  short: (s) => `Cut the vowel short in ${s}.`,
  double: (s) => `Press and hold the double consonant in ${s}.`,
  single: (s) => `Don't hold the consonant in ${s}. It's a light, single sound.`,
  voice: (s) => `Check the first sound of ${s}. Listen again for how soft or hard it is.`,
};
const ERROR_TEXT: Record<HearError, string> = {
  blocked: 'The microphone is blocked. Allow it for this site in your browser settings, then tap Say it again.',
  silent: "Nothing was heard. Tap Say it, then speak close to the phone.",
  offline: 'The voice check needs internet. You can still listen, or record yourself and compare.',
  'no-mic': 'No microphone was found, or another app is using it.',
  'no-kannada': "This browser can't check Kannada speech. Open the app in Chrome on Android, or record yourself and compare.",
  failed: "The voice check didn't start. Try again, or record yourself and compare.",
};

export interface PanelOptions {
  id?: string;
  also?: string[];
  /** Hide the Kannada until the learner has tried. */
  hidden?: boolean;
  onResult?: (r: Result, passed: boolean) => void;
}

let active: { cancel(): void } | undefined;
/** Stop any listening when the screen changes. */
export function stopAll() { active?.cancel(); active = undefined; window.speechSynthesis?.cancel(); }

export function speakerPanel(kn: string, o: PanelOptions = {}): HTMLElement & { reveal(): void } {
  const text = tiles(kn);
  const feedback = h('div', { class: 'feedback', 'aria-live': 'polite' });
  const playRow = h('div', { class: 'row' });
  const reveal = () => { text.hidden = false; playRow.hidden = false; };
  if (o.hidden) { text.hidden = true; playRow.hidden = true; }

  const play = async (slow: boolean) => {
    if (!(await speak(kn, slow))) {
      feedback.replaceChildren(h('p', null, 'The Kannada voice did not play. ', h('a', { href: '#/setup' }, 'Check the voice in Setup'), '.'));
    }
  };

  const setMarks = (marks: Mark[]) =>
    text.querySelectorAll('.syl').forEach((el, i) => { el.className = `syl ${marks[i] ?? ''}`; });

  const show = (r: Result) => {
    const passed = isClear(r);
    reveal();
    setMarks(r.marks);
    const flat = syllables(kn).flat();
    const seen = new Set<string>();
    const tips = r.tips.map((t) => TIPS[t.kind](flat[t.at]?.text.replace(/[^\u0c80-\u0cff]/g, '') ?? ''))
      .filter((t) => !seen.has(t) && seen.add(t)).slice(0, 2);
    const verdict = passed ? 'Clear. A Kannada speaker would likely understand that.'
      : r.score >= NEAR ? 'Nearly. Listen to the marked syllables and try again.'
        : 'Not yet. Play it slowly, then say it again.';
    feedback.replaceChildren(
      h('p', { class: `verdict ${passed ? 'good' : r.score >= NEAR ? 'close' : 'miss'}` }, verdict),
      h('p', { class: 'heard' }, 'Heard: ', h('span', { lang: 'kn' }, r.heard)),
      tips.length ? h('ul', null, ...tips.map((t) => h('li', null, t))) : '',
    );
    if (o.id) spoke(o.id, r.score);
    o.onResult?.(r, passed);
  };

  const micLabel = h('span', null, 'Say it');
  const micIcon = h('span', { class: 'swap' }, icon('mic'));
  const mic = h('button', { class: 'btn primary mic', type: 'button' }, micIcon, micLabel);
  let session: ReturnType<typeof listen> | undefined;
  const micState = (on: boolean) => {
    mic.classList.toggle('on', on);
    micLabel.textContent = on ? 'Listening, tap when done' : 'Say it';
    micIcon.replaceChildren(icon(on ? 'stop' : 'mic'));
  };
  mic.addEventListener('click', async () => {
    if (session) { session.stop(); return; }
    stopAll();
    setMarks([]);
    feedback.replaceChildren(h('p', { class: 'heard', lang: 'kn' }, ''));
    micState(true);
    const mine = listen((t) => { const p = feedback.querySelector('.heard'); if (p) p.textContent = t; });
    session = mine;
    let cancelled = false;
    active = { cancel() { cancelled = true; mine.cancel(); } };
    const heard = await mine.result;
    session = undefined;
    micState(false);
    if (cancelled) { feedback.replaceChildren(); return; }
    active = undefined;
    if ('error' in heard) feedback.replaceChildren(h('p', null, ERROR_TEXT[heard.error]));
    else show(judge(kn, o.also ?? [], heard.guesses));
  });

  // Recording works even where recognition doesn't.
  const recBtn = h('button', { class: 'link', type: 'button' }, 'Record and compare');
  let recording: { stop(): void } | undefined;
  recBtn.addEventListener('click', async () => {
    if (recording) { recording.stop(); return; }
    stopAll();
    try {
      const r = await record();
      recording = r;
      let dropped = false;
      active = { cancel() { dropped = true; r.stop(); } };
      recBtn.textContent = 'Recording, tap to stop';
      const blob = await r.done;
      recording = undefined;
      if (!dropped) {
        reveal();
        recBtn.textContent = 'Playing you, then the voice';
        await playBlob(blob);
        await speak(kn);
      }
    } catch {
      feedback.replaceChildren(h('p', null, ERROR_TEXT.blocked));
    }
    recording = undefined;
    recBtn.textContent = 'Record and compare';
  });

  playRow.append(
    h('button', { class: 'btn', type: 'button', onclick: () => play(false) }, icon('play'), 'Listen'),
    h('button', { class: 'btn', type: 'button', onclick: () => play(true) }, 'Slowly'));

  const el = h('div', { class: 'speaker' },
    text,
    playRow,
    canRecognise() && mic,
    feedback,
    canRecord() && recBtn,
  );
  return Object.assign(el, { reveal });
}
