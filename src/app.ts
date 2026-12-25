import { h, icon, shuffle } from './dom';
import { ALL, byId, CONSONANT_CHART, lessons, NOUNS, PAIRS, PATTERNS, UNITS, VOWEL_CHART, type Pair, type Phrase } from './data';
import { casual, iast, ipa } from './kannada';
import { Busy, headword, lookUp, wordLink } from './dictionary';
import { canRecognise, speak, voiceState } from './speech';
import { speakerPanel, stopAll } from './speaker';
import { lessonSteps, reviewSteps, runSession } from './session';
import * as store from './store';

const app = document.getElementById('app')!;
const main = h('main', null);

const TABS = [
  ['learn', 'Learn', 'learn'], ['review', 'Review', 'review'], ['build', 'Build', 'build'],
  ['sounds', 'Sounds', 'mic'], ['phrases', 'Phrases', 'phrases'], ['words', 'Words', 'words'],
] as const;
const nav = h('nav', { 'aria-label': 'Main' }, ...TABS.map(([id, label, ic]) => h('a', { href: `#/${id}`, 'data-tab': id }, icon(ic), label)));
app.append(main, nav);

const page = (...kids: Parameters<typeof h>[2][]) => main.replaceChildren(...kids.filter((k): k is Node => !!k && typeof k !== 'string'));
const top = (title: string, intro?: string) => h('header', { class: 'page-top' }, h('h1', null, title), intro && h('p', null, intro));

// ---------- Install ----------
interface InstallEvent extends Event { prompt(): Promise<void> }
let installEvent: InstallEvent | undefined;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e as InstallEvent;
  if (route()[0] === 'learn') render();
});
window.addEventListener('appinstalled', () => { installEvent = undefined; if (route()[0] === 'learn') render(); });
const installButton = () => installEvent && h('button', {
  class: 'btn', type: 'button',
  onclick: async () => { await installEvent?.prompt(); installEvent = undefined; render(); },
}, 'Install app');

// ---------- Learn ----------
function nextLesson() {
  for (const u of UNITS) {
    const ls = lessons(u);
    for (let i = 0; i < ls.length; i++) if (!store.isDone(`${u.id}/${i}`)) return { u, i, ps: ls[i] };
  }
  return undefined;
}

function learn() {
  const next = nextLesson();
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / 86_400_000);
  const today: Phrase = next?.ps[0] ?? ALL[day % ALL.length];
  const due = store.due().length;
  const streak = store.streak();
  const said = store.spokenToday();
  page(
    h('section', { class: 'hero' },
      h('div', { class: 'hero-top' },
        h('p', { class: 'brand' }, h('b', { lang: 'kn' }, 'ಮಾತು'), ' Maatu'),
        h('a', { class: 'iconbtn', href: '#/setup', 'aria-label': 'Setup' }, icon('gear'))),
      h('h1', null, today.en),
      speakerPanel(today.kn, { id: today.id, also: today.also })),
    h('section', { class: 'now' },
      next
        ? h('a', { class: 'btn red wide', href: `#/lesson/${next.u.id}/${next.i}` }, store.knownCount() ? `Continue: ${next.u.title}` : 'Start the first lesson')
        : h('p', null, 'You have finished every lesson. Keep reviewing to hold on to them.'),
      due > 0 && h('a', { class: 'btn wide', href: '#/review' }, `Review ${due} ${due === 1 ? 'phrase' : 'phrases'}`),
      (said > 0 || streak > 1) && h('p', { class: 'quiet' },
        `Spoken ${said} ${said === 1 ? 'time' : 'times'} today${streak > 1 ? `, ${streak} days in a row` : ''}.`),
      installButton()),
    h('section', { class: 'units' },
      h('h2', null, 'Situations'),
      ...UNITS.map((u) => h('article', { class: 'unit' },
        h('div', { class: 'sign', lang: 'kn' }, u.sign),
        h('div', { class: 'unit-text' },
          h('h3', null, u.title), h('p', null, u.goal),
          h('div', { class: 'lessons' }, ...lessons(u).map((_, i) => {
            const done = store.isDone(`${u.id}/${i}`);
            return h('a', { class: done ? 'lesson done' : 'lesson', href: `#/lesson/${u.id}/${i}`, 'aria-label': `${u.title}, lesson ${i + 1}${done ? ', done' : ''}` },
              done ? icon('check') : `Lesson ${i + 1}`);
          })))))),
  );
}

function lesson(unitId: string, index: number) {
  const u = UNITS.find((x) => x.id === unitId);
  const ps = u && lessons(u)[index];
  if (!u || !ps) { location.hash = '#/learn'; return; }
  runSession(main, lessonSteps(ps), (missed) => {
    store.finishLesson(`${u.id}/${index}`);
    finished('Lesson done', `You can now say ${ps.length} more things in Kannada.`, ps, missed);
  });
}

function review() {
  const ids = store.due().slice(0, 12);
  const ps = ids.map((id) => byId.get(id)).filter((p): p is Phrase => !!p);
  if (ps.length) {
    runSession(main, reviewSteps(ps), (missed) => finished('Review done', 'Phrases you know well now wait longer before they return.', ps, missed));
    return;
  }
  page(top('Review', store.knownCount()
    ? 'Nothing is due right now. Phrases come back here just before you would forget them.'
    : 'Phrases you learn come back here just before you would forget them. Finish a lesson to fill this up.'),
    h('div', { class: 'now' }, h('a', { class: 'btn red wide', href: '#/learn' }, 'Go to lessons')));
}

function finished(title: string, line: string, ps: Phrase[], missed: Phrase[]) {
  page(top(title, line),
    h('ul', { class: 'list' }, ...ps.map((p) => phraseRow(p, missed.includes(p) ? 'Needs practice' : undefined))),
    h('div', { class: 'now' }, h('a', { class: 'btn red wide', href: '#/learn' }, 'Back to lessons')));
  window.scrollTo(0, 0);
}

// ---------- Phrase rows and sheet ----------
function sheet(title: string, content: HTMLElement) {
  const d = h('dialog', { class: 'sheet', 'aria-label': title },
    h('div', { class: 'sheet-top' }, h('h2', null, title),
      h('button', { class: 'iconbtn', type: 'button', 'aria-label': 'Close', onclick: () => d.close() }, icon('close'))),
    content);
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { stopAll(); d.remove(); });
  document.body.append(d);
  d.showModal();
  return d;
}
function phraseRow(p: Phrase, flag?: string) {
  return h('li', null, h('button', {
    type: 'button', class: 'phrase', onclick: () => {
      sheet(p.en, h('div', null, speakerPanel(p.kn, { id: p.id, also: p.also }), p.note && h('p', { class: 'note' }, p.note)));
      void speak(p.kn);
    },
  }, h('span', { class: 'kn', lang: 'kn' }, p.kn), h('span', { class: 'ro' }, iast(p.kn)), h('span', { class: 'ipa' }, ipa(p.kn)), h('span', { class: 'en' }, p.en, flag && h('em', null, flag))));
}

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function phrases() {
  const out = h('div', null);
  const draw = (q: string) => {
    const f = fold(q.trim());
    const groups = UNITS.map((u) => ({ u, ps: u.phrases.filter((p) => !f || fold(`${p.en} ${iast(p.kn)} ${casual(p.kn)}`).includes(f) || p.kn.includes(q.trim()) || fold(u.title).includes(f)) })).filter((g) => g.ps.length);
    out.replaceChildren(...(groups.length
      ? groups.map((g) => h('section', null, h('h2', null, g.u.title), h('ul', { class: 'list' }, ...g.ps.map((p) => phraseRow(p)))))
      : [h('p', { class: 'pad' }, `No phrase matches "${q}". `,
        h('a', { href: `#/words/${encodeURIComponent(q.trim())}` }, 'Look it up in the dictionary'), '.')]));
  };
  draw('');
  page(top('Phrases', 'Find what you need and hold up the phone to play it.'),
    h('div', { class: 'pad' }, h('input', { type: 'search', placeholder: 'Search, for example "bill"', 'aria-label': 'Search phrases', oninput: (e: Event) => draw((e.target as HTMLInputElement).value) })), out);
}

// ---------- Dictionary and favourites ----------
function wordRow(word: store.Favourite, onClose?: () => void) {
  const fav = h('button', { class: 'iconbtn fav', type: 'button', 'aria-label': `Favourite ${iast(word.kn)}` }, icon('heart'));
  const mark = () => fav.setAttribute('aria-pressed', String(store.isFavourite(word.kn)));
  fav.addEventListener('click', () => { store.toggleFavourite(word); mark(); });
  mark();
  const meanings = word.meanings ?? [];
  return h('li', { class: 'entry' }, h('button', {
    type: 'button', class: 'phrase', onclick: () => {
      const label = () => (store.isFavourite(word.kn) ? 'Remove from favourites' : 'Add to favourites');
      const keep = h('button', {
        class: 'btn wide', type: 'button',
        onclick: () => { store.toggleFavourite(word); keep.textContent = label(); mark(); },
      }, label());
      const d = sheet(iast(word.kn), h('div', { class: 'stack' },
        speakerPanel(word.kn),
        meanings.length
          ? h('ol', { class: 'meanings' }, ...meanings.map((m) => h('li', null, m.pos && h('i', null, `${m.pos} `), m.text)))
          : h('p', null, word.en),
        keep,
        h('p', { class: 'quiet' }, h('a', { href: wordLink(word.kn), target: '_blank', rel: 'noopener' }, 'Full entry on Wiktionary (needs internet)'))));
      if (onClose) d.addEventListener('close', onClose);
      void speak(word.kn);
    },
  }, h('span', { class: 'kn', lang: 'kn' }, word.kn), h('span', { class: 'ro' }, iast(word.kn)), h('span', { class: 'ipa' }, ipa(word.kn)), h('span', null, word.en)), fav);
}

/** Does this Kannada, with its English, match what was typed? */
function matches(typed: string, kn: string, english: string) {
  const start = new RegExp(`(^|[^a-z])${fold(typed).replace(/[.*+?^$()]/g, '\\$&')}`);
  return kn.includes(typed) || start.test(fold(english)) || start.test(fold(casual(kn)));
}
/** Phrases already in the app that use the word. These work offline. */
const phrasesWith = (word: string) => ALL.filter((p) => matches(word, p.kn, p.en)).slice(0, 5);
const favouritesWith = (word: string) => store.favourites()
  .filter((w) => matches(word, w.kn, [w.en, ...(w.meanings ?? []).map((m) => m.text)].join('; ')));

function dictionary(encoded = '') {
  let query = encoded;
  try { query = decodeURIComponent(encoded); } catch { /* typed by hand into the address */ }
  query = query.trim();

  const input = h('input', { type: 'search', value: query, placeholder: 'water, or ನೀರು', 'aria-label': 'Word in English or Kannada', enterkeyhint: 'search', autocapitalize: 'none' });
  const form = h('form', {
    class: 'pad lookup', role: 'search', onsubmit: (e: Event) => {
      e.preventDefault();
      const next = `#/words/${encodeURIComponent(input.value.trim())}`;
      if (location.hash === next) render(); else location.hash = next;
    },
  }, input, h('button', { class: 'btn primary', type: 'submit' }, 'Look up'));

  const results = h('section', { 'aria-live': 'polite' });
  const saved = h('section', null);
  const drawSaved = () => {
    const words = store.favourites();
    saved.replaceChildren(h('h2', null, 'Favourites'), words.length
      ? h('ul', { class: 'list' }, ...words.map((w) => wordRow(w, drawSaved)))
      : h('p', { class: 'pad quiet' }, 'Tap the heart on a word to keep it here. Favourites work without internet.'));
  };

  const search = async () => {
    results.replaceChildren(h('p', { class: 'pad' }, 'Looking up…'));
    try {
      const words = await lookUp(query);
      results.replaceChildren(words.length
        ? h('ul', { class: 'list' }, ...words.map((w) => wordRow({
          kn: w.kn, en: [...new Set(w.meanings.map((m) => m.text))].slice(0, 2).join('; '), meanings: w.meanings.slice(0, 8),
        })))
        : h('p', { class: 'pad' }, `No Kannada word found for "${query}". Try one word in its plain form, like "eat" rather than "eating".`));
    } catch (e) {
      const mine = favouritesWith(word);
      results.replaceChildren(h('div', { class: 'pad stack' },
        h('p', null, e instanceof Busy ? 'Wiktionary is busy just now. Wait a minute, then try again.' : "You seem to be offline, or Wiktionary can't be reached. Your favourites still work."),
        h('button', { class: 'btn', type: 'button', onclick: search }, 'Try again')));
      if (mine.length) results.append(h('h2', null, 'From your favourites'), h('ul', { class: 'list' }, ...mine.map((w) => wordRow(w))));
    }
  };

  const word = headword(query);
  const inApp = word ? phrasesWith(word) : [];
  const credit = h('p', { class: 'pad quiet credit' }, 'Dictionary results come from ',
    h('a', { href: 'https://en.wiktionary.org', target: '_blank', rel: 'noopener' }, 'Wiktionary'),
    ' (CC BY-SA). The words you look up are sent to it.');
  page(top('Dictionary', 'Look up a word in English or in Kannada script.'), form,
    word ? results : saved,
    !word && h('div', { class: 'pad bank examples' }, ...['water', 'friend', 'book', 'ಮನೆ'].map((w) => h('a', { class: 'lesson', href: `#/words/${encodeURIComponent(w)}` }, w))),
    inApp.length > 0 && h('section', null, h('h2', null, 'Phrases that use it'), h('ul', { class: 'list' }, ...inApp.map((p) => phraseRow(p)))),
    credit);
  if (word) void search(); else drawSaved();
}

// ---------- Build ----------
let pat = PATTERNS[0];
let noun = NOUNS[0];
function build() {
  if (!noun.kinds.includes(pat.kind)) noun = NOUNS.find((n) => n.kinds.includes(pat.kind))!;
  const kn = [pat.before, noun.kn, pat.after].filter(Boolean).join(' ');
  const slot = (name: string, items: { label: string; sub: string; on: boolean; pick(): void }[]) =>
    h('fieldset', null, h('legend', null, name), h('div', { class: 'bank' }, ...items.map((i) =>
      h('button', { type: 'button', class: 'chip', 'aria-pressed': String(i.on), onclick: () => { i.pick(); stopAll(); const y = window.scrollY; build(); window.scrollTo(0, y); } },
        h('span', null, i.label), h('small', null, i.sub)))));
  page(top('Build a sentence', 'Six patterns cover most daily needs. Swap the word and say it.'),
    h('section', { class: 'built' }, h('h2', null, pat.en(noun.en)),
      speakerPanel(kn, { also: pat.also?.(noun.kn) }), h('p', { class: 'note' }, pat.hint)),
    h('div', { class: 'pad' },
      slot('Pattern', PATTERNS.map((p) => ({ label: p.en('…'), sub: [iast(p.before), '…', iast(p.after)].filter(Boolean).join(' '), on: p === pat, pick: () => { pat = p; } }))),
      slot('Word', NOUNS.filter((n) => n.kinds.includes(pat.kind)).map((n) => ({ label: n.en, sub: `${iast(n.kn)} ${ipa(n.kn)}`, on: n === noun, pick: () => { noun = n; } })))));
}

// ---------- Sounds ----------
function pairBlock(p: Pair) {
  const status = h('p', { role: 'status', class: 'quiet' });
  const words = [p.a, p.b];
  let answer = -1;
  const say = ([kn, en]: [string, string]) => { sheet(en, h('div', null, speakerPanel(kn))); void speak(kn); };
  const buttons = words.map((wd, i) => h('button', {
    type: 'button', class: 'chip', onclick: () => {
      if (answer < 0) { say(wd); return; }
      status.textContent = i === answer ? 'Yes, that was it.' : `It was ${iast(words[answer][0])}, ${words[answer][1]}.`;
      answer = -1;
    },
  }, h('span', { lang: 'kn' }, wd[0]), h('small', null, `${iast(wd[0])} ${ipa(wd[0])}, ${wd[1]}`)));
  return h('article', { class: 'pair' }, h('h3', null, p.title), h('p', null, p.how),
    h('div', { class: 'bank' }, ...buttons),
    voiceState() !== 'missing' && h('button', {
      type: 'button', class: 'link', onclick: () => {
        answer = Math.random() < 0.5 ? 0 : 1;
        status.textContent = 'Which word was that? Tap it.';
        void speak(words[answer][0]);
      },
    }, 'Test my ear'), status);
}
function sounds() {
  const chart = (rows: [string, string, string][]) => h('div', { class: 'chart' }, ...rows.map(([l, word, en]) =>
    h('button', {
      type: 'button', 'aria-label': `${iast(l)}, as in ${iast(word)}, ${en}`,
      onclick: () => { sheet(`${iast(l)}, as in "${en}"`, h('div', null, speakerPanel(word))); void speak(`${l}. ${word}`); },
    }, h('b', { lang: 'kn' }, l), h('small', null, iast(l)), h('small', { class: 'ipa' }, ipa(l)))));
  page(top('Sounds'),
    h('section', { class: 'rules' },
      h('p', null, h('b', null, 'ā'), 'A line on top means hold the vowel twice as long.'),
      h('p', null, h('b', null, 'ṭ'), 'A dot underneath means curl your tongue back: ṭ, ḍ, ṇ, ḷ.'),
      h('p', null, h('b', null, 'tt'), 'A doubled letter means pause on it, then release.')),
    h('section', null, h('h2', null, 'Pairs that change the meaning'), ...shuffleOnce().map(pairBlock)),
    h('section', null, h('h2', null, 'Vowels'), chart(VOWEL_CHART)),
    h('section', null, h('h2', null, 'Consonants'), chart(CONSONANT_CHART)));
}
let pairOrder: Pair[] | undefined;
const shuffleOnce = () => (pairOrder ??= store.knownCount() > 20 ? shuffle(PAIRS) : PAIRS);

// ---------- Setup ----------
function setup() {
  const v = voiceState();
  const sample = h('p', { role: 'status', class: 'quiet' });
  const rate = h('input', { type: 'range', min: 0.6, max: 1.1, step: 0.05, value: store.settings.rate, id: 'rate' });
  rate.addEventListener('change', () => { store.settings.rate = Number(rate.value); store.save(); void speak('ನಮಸ್ಕಾರ, ಹೇಗಿದ್ದೀರಾ?'); });
  const ro = h('input', { type: 'checkbox', id: 'ro', checked: store.settings.roman });
  ro.addEventListener('change', () => { store.settings.roman = ro.checked; store.save(); });
  page(top('Setup'),
    h('section', { class: 'pad stack' },
      h('h2', null, 'Kannada voice'),
      h('p', null, v === 'ready' ? 'A Kannada voice is ready on this device.'
        : v === 'missing' ? 'This device has no Kannada voice yet.' : 'Tap to check that you can hear Kannada.'),
      h('button', { class: 'btn', type: 'button', onclick: async () => { sample.textContent = (await speak('ನಮಸ್ಕಾರ, ಹೇಗಿದ್ದೀರಾ?')) ? 'If you heard nothing, follow the steps below.' : 'No voice played. Follow the steps below.'; } }, icon('play'), 'Test the voice'), sample,
      h('details', { open: v === 'missing' }, h('summary', null, 'How to add a Kannada voice'),
        h('p', null, 'Android: open Settings, search for "Text-to-speech", choose Speech Services by Google, then Install voice data, and pick Kannada. Reopen this app.'),
        h('p', null, 'iPhone: open Settings, then Accessibility, and look under spoken content for Voices. Add Kannada if it is listed.')),
      h('label', { for: 'rate' }, 'Speaking speed'), rate,
      h('h2', null, 'Voice check'),
      h('p', null, canRecognise()
        ? 'Tap Say it on any phrase. The app compares what it heard with the phrase, sound by sound.'
        : "This browser can't check speech. Use Chrome on Android for that. Here you can record yourself and compare by ear."),
      h('p', { class: 'quiet' }, "It tells you whether you would be understood, not how native you sound. Your browser's speech service, such as Google's in Chrome, processes the audio. This app doesn't store it."),
      h('h2', null, 'Display'),
      h('label', { class: 'check' }, ro, 'Show IAST and IPA pronunciation'),
      h('h2', null, 'Progress'),
      h('p', null, `${store.knownCount()} of ${ALL.length} phrases started. Progress is saved on this device only.`),
      h('button', { class: 'btn', type: 'button', onclick: () => { if (confirm('Erase all progress on this device? Your favourite words are kept. This cannot be undone.')) { store.reset(); render(); } } }, 'Erase progress'),
      installButton()));
}

// ---------- Routing ----------
const route = () => location.hash.replace(/^#\/?/, '').split('/').map((s, i) => (i === 0 && !s ? 'learn' : s));
function render() {
  stopAll();
  document.querySelectorAll('dialog').forEach((d) => d.close());
  const [name, a, b] = route();
  document.body.dataset.page = name;
  nav.querySelectorAll('a').forEach((el) => {
    if (el.dataset.tab === name) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
  if (name === 'lesson') lesson(a, Number(b));
  else if (name === 'review') review();
  else if (name === 'build') build();
  else if (name === 'sounds') sounds();
  else if (name === 'phrases') phrases();
  else if (name === 'words') dictionary(a);
  else if (name === 'setup') setup();
  else learn();
}
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
render();

// ---------- Offline ----------
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
      const reg = await navigator.serviceWorker.ready;
      const files = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith('http'));
      reg.active?.postMessage({ precache: files });
    } catch { /* the app still works online */ }
  });
}
