// Word lookups from Wiktionary. Its API is free and needs no key; its text is CC BY-SA 4.0.
const WIKI = 'https://en.wiktionary.org';
const KANNADA = /[\u0c80-\u0cff]/;

export interface Meaning { pos: string; text: string }
export interface Word { kn: string; meanings: Meaning[] }

export const wordLink = (kn: string) => `${WIKI}/wiki/${encodeURIComponent(kn)}#Kannada`;

export class Busy extends Error {}

async function get<T>(url: string): Promise<T | undefined> {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (r.status === 404) return undefined;
  if (r.status === 429) throw new Busy();
  if (!r.ok) throw new Error(`Wiktionary replied ${r.status}`);
  return r.json() as Promise<T>;
}

interface ApiReply {
  error?: { code: string };
  parse?: { wikitext: string };
  query?: { search?: { title: string }[]; prefixsearch?: { title: string }[] };
}
async function api(params: Record<string, string>): Promise<ApiReply> {
  const reply = await get<ApiReply>(`${WIKI}/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`);
  if (!reply || (reply.error && reply.error.code !== 'missingtitle')) throw new Error(reply?.error?.code ?? 'No reply');
  return reply;
}

/** Definitions arrive as HTML. Only their text is kept, without examples or sub-senses. */
function plain(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('style, sup, ol, ul, dl').forEach((el) => el.remove());
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

type Definitions = Record<string, { partOfSpeech: string; definitions: { definition: string }[] }[]>;
async function define(kn: string): Promise<Word | undefined> {
  const data = await get<Definitions>(`${WIKI}/api/rest_v1/page/definition/${encodeURIComponent(kn)}`);
  const meanings = (data?.kn ?? []).flatMap((e) =>
    e.definitions.map((d) => ({ pos: e.partOfSpeech.toLowerCase(), text: plain(d.definition) }))).filter((m) => m.text);
  return meanings.length ? { kn, meanings } : undefined;
}

/** Defines several words. One failure is skipped; if all fail, that is an error. */
async function defineAll(titles: string[]): Promise<Word[]> {
  const done = await Promise.allSettled(titles.filter((t) => KANNADA.test(t)).slice(0, 6).map(define));
  const [first] = done;
  if (first?.status === 'rejected' && done.every((d) => d.status === 'rejected')) throw first.reason;
  return done.flatMap((d) => (d.status === 'fulfilled' && d.value ? [d.value] : []));
}

const PARTS = /^(Noun|Verb|Adjective|Adverb|Pronoun|Numeral|Interjection|Preposition|Conjunction|Determiner)$/;

/** Reads the Kannada lines out of the translation tables on an English entry. */
export function translations(wikitext: string, english: string): Word[] {
  const found = new Map<string, Meaning[]>();
  let inEnglish = true, unchecked = false, pos = '', gloss = '';
  for (const raw of wikitext.split('\n')) {
    // [[page|shown]] becomes shown, so that its bar is not read as a template's.
    const line = raw.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1');
    const head = line.match(/^(=+)\s*([^=]+?)\s*=+\s*$/);
    if (head) {
      if (head[1].length === 2) inEnglish = head[2] === 'English';
      else if (PARTS.test(head[2])) pos = head[2].toLowerCase();
      continue;
    }
    if (line.startsWith('{{checktrans-top')) unchecked = true;
    if (line.startsWith('{{trans-bottom')) unchecked = false;
    const top = line.match(/^\{\{trans-top(?:-also)?\s*(?:\|(.*))?\}\}/);
    if (top) gloss = (top[1] ?? '').replace(/\{\{[^{}]*\}\}/g, '').split('|').find((p) => p && !p.includes('=')) ?? '';
    if (!inEnglish || unchecked || !/^\*:?\s*Kannada:/.test(line)) continue;
    for (const m of line.matchAll(/\{\{tt?\+?\|kn\|([^|{}]+)/g)) {
      const kn = m[1].trim().normalize('NFC');
      if (!KANNADA.test(kn)) continue;
      const meanings = found.get(kn) ?? [];
      const what = gloss.replace(/'{2,}/g, '').trim();
      meanings.push({ pos, text: what ? `${english}: ${what}` : english });
      found.set(kn, meanings);
    }
  }
  return [...found].map(([kn, meanings]) => ({ kn, meanings }));
}

const page = async (title: string) => (await api({ action: 'parse', page: title, prop: 'wikitext' })).parse?.wikitext ?? '';

async function fromEnglish(word: string): Promise<Word[]> {
  let text = await page(word);
  // Common words keep their translation tables on a page of their own.
  if (text.includes('{{see translation subpage')) text += `\n==English==\n${await page(`${word}/translations`)}`;
  const listed = translations(text, word);
  if (listed.length) return listed.slice(0, 8);
  // No translation listed: find Kannada entries whose meaning mentions the word.
  const hits = await api({ action: 'query', list: 'search', srsearch: `"${word}" incategory:"Kannada lemmas"`, srlimit: '10' });
  const words = await defineAll((hits.query?.search ?? []).map((s) => s.title));
  const mentions = new RegExp(`\\b${word.replace(/[.*+?^$()]/g, '\\$&')}\\b`, 'i');
  return words.filter((w) => w.meanings.some((m) => mentions.test(m.text)));
}

async function fromKannada(kn: string): Promise<Word[]> {
  const exact = await define(kn);
  if (exact) return [exact];
  // Half typed: offer the words that start the same way.
  const near = await api({ action: 'query', list: 'prefixsearch', pssearch: kn, pslimit: '8' });
  return defineAll((near.query?.prefixsearch ?? []).map((s) => s.title));
}

/** What was typed, without the parts that are not the word itself. */
export const headword = (typed: string) => typed.normalize('NFC').replace(/["\\{}[\]|<>#/?!.,]/g, ' ')
  .replace(/\s+/g, ' ').trim().replace(/^(to|a|an|the) /i, '');

const cache = new Map<string, Word[]>();
export async function lookUp(typed: string): Promise<Word[]> {
  const word = headword(typed);
  if (!word) return [];
  const saved = cache.get(word);
  if (saved) return saved;
  let words: Word[];
  if (KANNADA.test(word)) words = await fromKannada(word);
  else {
    words = await fromEnglish(word.toLowerCase());
    // Names and places keep their capital letter.
    if (!words.length && word !== word.toLowerCase()) words = await fromEnglish(word);
  }
  cache.set(word, words);
  return words;
}
