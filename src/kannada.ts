// Kannada script tools: syllables, pronunciation spelling, and speech comparison.

const VIRAMA = '್';
const ZW = /[\u200b\u200c\u200d]/g;

// Each letter as [IAST, IPA]. IAST has no short e and o, so Kannada uses e/ē and o/ō (as ISO 15919 does).
const table = (rows: string) => Object.fromEntries(rows.trim().split(/\s+/).map((r) => {
  const [kn, iast, ipa] = r.split(':');
  return [kn, [iast, ipa] as const];
}));
const CONSONANTS = table(`
  ಕ:k:k ಖ:kh:kʰ ಗ:g:ɡ ಘ:gh:ɡʱ ಙ:ṅ:ŋ
  ಚ:c:tʃ ಛ:ch:tʃʰ ಜ:j:dʒ ಝ:jh:dʒʱ ಞ:ñ:ɲ
  ಟ:ṭ:ʈ ಠ:ṭh:ʈʰ ಡ:ḍ:ɖ ಢ:ḍh:ɖʱ ಣ:ṇ:ɳ
  ತ:t:t̪ ಥ:th:t̪ʰ ದ:d:d̪ ಧ:dh:d̪ʱ ನ:n:n
  ಪ:p:p ಫ:ph:pʰ ಬ:b:b ಭ:bh:bʱ ಮ:m:m
  ಯ:y:j ರ:r:ɾ ಲ:l:l ವ:v:ʋ ಶ:ś:ʃ ಷ:ṣ:ʂ ಸ:s:s ಹ:h:h ಳ:ḷ:ɭ
`);
const VOWELS = table(`
  ಅ:a:a ಆ:ā:aː ಇ:i:i ಈ:ī:iː ಉ:u:u ಊ:ū:uː ಋ:ṛ:ɾu
  ಎ:e:e ಏ:ē:eː ಐ:ai:ai̯ ಒ:o:o ಓ:ō:oː ಔ:au:au̯
`);
/** English words where ಫ is said as f. */
const F_LOANS = /ಕಾಫಿ|ಫೋನ್/;
/** Before these, ಂ takes the nasal made in the same place. */
const NASALS: [string, string][] = [['ಕಖಗಘ', 'ŋ'], ['ಚಛಜಝ', 'ɲ'], ['ಟಠಡಢ', 'ɳ'], ['ತಥದಧನಸ', 'n']];
const SIGNS: Record<string, string> = {
  'ಾ': 'ಆ', 'ಿ': 'ಇ', 'ೀ': 'ಈ', 'ು': 'ಉ', 'ೂ': 'ಊ', 'ೃ': 'ಋ',
  'ೆ': 'ಎ', 'ೇ': 'ಏ', 'ೈ': 'ಐ', 'ೊ': 'ಒ', 'ೋ': 'ಓ', 'ೌ': 'ಔ',
};
const isLetter = (c: string) => c in CONSONANTS || c in VOWELS;

export interface Syllable { text: string; iast: string; ipa: string }

function split(word: string): string[] {
  const out: string[] = [];
  let prev = '';
  for (const c of word.normalize('NFC')) {
    if (out.length && (!isLetter(c) || prev === VIRAMA)) out[out.length - 1] += c;
    else out.push(c);
    prev = c;
  }
  return out;
}

function transcribe(cluster: string, next: string | undefined, loanF: boolean): Omit<Syllable, 'text'> {
  let iast = '', ipa = '';
  let open = false; // a consonant is waiting for its vowel
  let last = '';
  const add = ([r, p]: readonly [string, string]) => { iast += r; ipa += p; };
  const inherent = () => { if (open) { add(VOWELS['ಅ']); open = false; } };
  for (const c of cluster) {
    if (c in CONSONANTS) {
      const [r, p] = CONSONANTS[c];
      const said = c === 'ಫ' && loanF ? 'f' : p;
      iast += r;
      // A doubled consonant is one long sound.
      ipa = c === last && ipa.endsWith(said) ? `${ipa}ː` : ipa + said;
      last = c;
      open = true;
    } else if (c in VOWELS) add(VOWELS[c]);
    else if (c in SIGNS) { add(VOWELS[SIGNS[c]]); open = false; }
    else if (c === VIRAMA) open = false;
    else if (c === 'ಂ') { inherent(); add(['ṃ', NASALS.find(([set]) => next && set.includes(next[0]))?.[1] ?? 'm']); }
    else if (c === 'ಃ') { inherent(); add(['ḥ', 'h']); }
    else if (!/[\u200b-\u200d]/.test(c)) { inherent(); iast += c; if (!/\p{P}/u.test(c)) ipa += c; }
  }
  inherent();
  return { iast, ipa };
}

/** Words, each as a list of syllables in IAST and IPA. */
export function syllables(phrase: string): Syllable[][] {
  return phrase.split(/\s+/).filter(Boolean).map((w) => {
    const parts = split(w);
    const loanF = F_LOANS.test(w);
    return parts.map((text, i) => ({ text, ...transcribe(text, parts[i + 1], loanF) }));
  });
}

const join = (phrase: string, key: 'iast' | 'ipa') =>
  syllables(phrase).map((w) => w.map((s) => s[key]).join('')).join(' ');
export const iast = (phrase: string) => join(phrase, 'iast');
/** Broad IPA, worked out from the spelling. */
export const ipa = (phrase: string) => `/${join(phrase, 'ipa')}/`;

/** The way people type Kannada in English letters, so that search finds "chennagi" and "nange". */
export const casual = (phrase: string) => iast(phrase)
  .replace(/c(h?)/g, (_, h) => (h ? 'chh' : 'ch')).replace(/[śṣ]/g, 'sh').replace(/ṛ/g, 'ru')
  .replace(/ṃ(?=[pbm]|$|[^\p{L}])/gu, 'm').replace(/ṃ/g, 'n').replace(/ph/g, 'f');

// ---------- Comparison ----------

interface Sound { s: string; at: number; double?: boolean }

/** The recogniser often writes loanwords in English and numbers as digits. */
const LATIN: Record<string, string> = {
  bus: 'ಬಸ್', bill: 'ಬಿಲ್', meter: 'ಮೀಟರ್', coffee: 'ಕಾಫಿ', tea: 'ಟೀ', stop: 'ಸ್ಟಾಪ್', metro: 'ಮೆಟ್ರೋ',
  station: 'ಸ್ಟೇಷನ್', upi: 'ಯುಪಿಐ', parcel: 'ಪಾರ್ಸೆಲ್', gate: 'ಗೇಟ್', clean: 'ಕ್ಲೀನ್', traffic: 'ಟ್ರಾಫಿಕ್',
  gas: 'ಗ್ಯಾಸ್', current: 'ಕರೆಂಟ್', phone: 'ಫೋನ್', police: 'ಪೊಲೀಸ್', doctor: 'ಡಾಕ್ಟರ್', ambulance: 'ಆಂಬ್ಯುಲೆನ್ಸ್',
  time: 'ಟೈಮ್', kg: 'ಕೆಜಿ', tomato: 'ಟೊಮೆಟೊ', english: 'ಇಂಗ್ಲಿಷ್', majestic: 'ಮೆಜೆಸ್ಟಿಕ್', ticket: 'ಟಿಕೆಟ್',
  auto: 'ಆಟೋ', tata: 'ಟಾಟಾ', ravi: 'ರವಿ', atm: 'ಎಟಿಎಂ',
};
const NUMBERS: Record<string, string> = {
  1: 'ಒಂದು', 2: 'ಎರಡು', 3: 'ಮೂರು', 4: 'ನಾಲ್ಕು', 5: 'ಐದು', 6: 'ಆರು', 7: 'ಏಳು', 8: 'ಎಂಟು', 9: 'ಒಂಬತ್ತು', 10: 'ಹತ್ತು',
  20: 'ಇಪ್ಪತ್ತು', 30: 'ಮೂವತ್ತು', 40: 'ನಲವತ್ತು', 50: 'ಐವತ್ತು', 100: 'ನೂರು',
};

export function normalise(text: string): string {
  return text.normalize('NFC').toLowerCase().replace(ZW, '')
    .replace(/[೦-೯]/g, (d) => String(d.charCodeAt(0) - 0xce6))
    .replace(/\d+/g, (n) => ` ${NUMBERS[n] ?? n} `)
    .replace(/[a-z]+/g, (w) => LATIN[w] ?? w)
    .replace(/[^\u0c80-\u0cffa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function sounds(clusters: string[]): Sound[] {
  const out: Sound[] = [];
  const push = (s: string, at: number) => out.push({ s, at, double: out[out.length - 1]?.s === s });
  clusters.forEach((cluster, at) => {
    let open = false;
    for (const c of cluster) {
      if (c in CONSONANTS) { push(c, at); open = true; }
      else if (c in SIGNS) { push(SIGNS[c], at); open = false; }
      else if (c === VIRAMA) open = false;
      else if (c in VOWELS) push(c, at);
      else if (/[a-z0-9]/.test(c)) push(c, at);
      else {
        if (open) { push('ಅ', at); open = false; }
        if (c === 'ಂ') push(c, at);
      }
    }
    if (open) push('ಅ', at);
  });
  return out;
}

export type TipKind = 'curl' | 'flat' | 'long' | 'short' | 'double' | 'single' | 'voice';
const pairs = (list: string) => list.split(' ').map((p) => [p[0], p[1]] as const);
const DENTAL_CURLED = pairs('ತಟ ಥಠ ದಡ ಧಢ ನಣ ಲಳ');
const SHORT_LONG = pairs('ಅಆ ಇಈ ಉಊ ಎಏ ಒಓ');
const VOICING = pairs('ಕಗ ಚಜ ಟಡ ತದ ಪಬ');
const BREATHY = pairs('ಕಖ ಗಘ ಚಛ ಜಝ ಟಠ ಡಢ ತಥ ದಧ ಪಫ ಬಭ');

function difference(want: string, got: string): { cost: number; tip?: TipKind } {
  if (want === got) return { cost: 0 };
  const both = want + got;
  if (/^[ಶಷ]{2}$/.test(both)) return { cost: 0 };
  if (both.includes('ಂ') && /[ನಮಣಙಞ]/.test(both)) return { cost: 0 };
  for (const [a, b] of BREATHY) if (both === a + b || both === b + a) return { cost: 0.15 };
  for (const [flat, curled] of DENTAL_CURLED) {
    if (both === curled + flat) return { cost: 0.45, tip: 'curl' };
    if (both === flat + curled) return { cost: 0.45, tip: 'flat' };
  }
  for (const [short, long] of SHORT_LONG) {
    if (both === long + short) return { cost: 0.4, tip: 'long' };
    if (both === short + long) return { cost: 0.4, tip: 'short' };
  }
  for (const [a, b] of VOICING) if (both === a + b || both === b + a) return { cost: 0.6, tip: 'voice' };
  if (/^[ಸಶಷ]{2}$/.test(both)) return { cost: 0.4 };
  const v = (c: string) => c in VOWELS;
  return { cost: v(want) && v(got) ? 0.8 : v(want) !== v(got) ? 1.4 : 1 };
}

export type Mark = 'good' | 'close' | 'miss';
export interface Tip { kind: TipKind; at: number }
export interface Result { score: number; marks: Mark[]; tips: Tip[]; heard: string }

const flatClusters = (t: string) => t.split(' ').flatMap(split);

export function compare(target: string, heard: string): Result {
  // Marks line up with syllables(target), whose clusters may carry punctuation.
  const want = sounds(target.split(/\s+/).filter(Boolean).flatMap(split));
  const clean = normalise(heard);
  const got = sounds(flatClusters(clean));
  const n = want.length, m = got.length;
  const drop = (x: Sound) => (x.double ? 0.45 : 0.9);
  const d = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) d[i][0] = d[i - 1][0] + drop(want[i - 1]);
  for (let j = 1; j <= m; j++) d[0][j] = d[0][j - 1] + drop(got[j - 1]);
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    d[i][j] = Math.min(
      d[i - 1][j - 1] + difference(want[i - 1].s, got[j - 1].s).cost,
      d[i - 1][j] + drop(want[i - 1]),
      d[i][j - 1] + drop(got[j - 1]),
    );
  }
  const count = want.length ? want[n - 1].at + 1 : 0;
  const worst = new Array<number>(count).fill(0);
  const tips: Tip[] = [];
  const hit = (at: number, cost: number, tip?: TipKind) => {
    worst[at] = Math.max(worst[at] ?? 0, cost);
    if (tip) tips.unshift({ kind: tip, at });
  };
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i && j) {
      const diff = difference(want[i - 1].s, got[j - 1].s);
      if (eq(d[i][j], d[i - 1][j - 1] + diff.cost)) { hit(want[i - 1].at, diff.cost, diff.tip); i--; j--; continue; }
    }
    if (i && eq(d[i][j], d[i - 1][j] + drop(want[i - 1]))) {
      hit(want[i - 1].at, drop(want[i - 1]), want[i - 1].double ? 'double' : undefined); i--; continue;
    }
    const extra = got[j - 1];
    if (n) hit(want[Math.max(0, i - 1)].at, extra.double ? 0.45 : 0.5, extra.double ? 'single' : undefined);
    j--;
  }
  return {
    score: n ? Math.max(0, 1 - d[n][m] / n) : 0,
    marks: worst.map((w) => (w <= 0.2 ? 'good' : w <= 0.6 ? 'close' : 'miss')),
    tips, heard: heard.trim(),
  };
}

/** Best match across the recogniser's guesses and the accepted ways to say it. */
export function judge(target: string, also: string[], guesses: string[]): Result {
  let best: Result | undefined;
  guesses.forEach((guess, rank) => {
    const direct = compare(target, guess);
    direct.score = Math.max(0, direct.score - rank * 0.03);
    if (!best || direct.score > best.score) best = direct;
    for (const other of also) {
      const r = compare(other, guess);
      r.score = Math.max(0, r.score - rank * 0.03);
      // Another accepted form: its syllables differ, so mark the shown phrase as a whole.
      if (r.score >= 0.9 && r.score > best.score) best = { ...r, marks: direct.marks.map(() => 'good'), tips: [] };
    }
  });
  return best ?? { score: 0, marks: [], tips: [], heard: '' };
}

/** Clear enough: high overall, nothing missed, and no slip that could turn a short word into another. */
export const isClear = (r: Result) =>
  r.score >= 0.88 && !r.marks.includes('miss')
  && r.marks.filter((m) => m === 'close').length <= Math.floor(r.marks.length / 4);
export const NEAR = 0.7;
