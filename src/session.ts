// A run of short exercises, used by lessons and by review.
import { h, icon, shuffle } from './dom';
import { ALL, type Phrase } from './data';
import { iast, ipa } from './kannada';
import { grade, known } from './store';
import { canRecognise, speak, voiceState } from './speech';
import { speakerPanel, stopAll } from './speaker';

type Step = { kind: 'meet' | 'hear' | 'pick' | 'build' | 'recall'; p: Phrase; retry?: boolean };

export function lessonSteps(ps: Phrase[]): Step[] {
  const steps: Step[] = [];
  ps.forEach((p, i) => {
    steps.push({ kind: 'meet', p });
    // Test an earlier phrase right after a new one, while it is slipping away.
    if (i > 0) steps.push({ kind: i % 2 ? 'hear' : 'pick', p: ps[i - 1] });
  });
  const long = ps.filter((p) => p.kn.split(' ').length > 2);
  if (long.length) steps.push({ kind: 'build', p: shuffle(long)[0] });
  shuffle(ps).forEach((p) => steps.push({ kind: 'recall', p }));
  return steps;
}
export const reviewSteps = (ps: Phrase[]): Step[] =>
  ps.map((p, i) => ({ kind: i % 3 === 1 ? 'hear' : 'recall', p }));

export function runSession(root: HTMLElement, steps: Step[], end: (missed: Phrase[]) => void) {
  const queue = [...steps];
  const missed = new Set<Phrase>();
  let at = 0;

  const result = (s: Step, ok: boolean) => {
    if (s.kind === 'recall') { if (!s.retry || !ok) grade(s.p.id, ok); }
    else if (!ok && known(s.p.id)) grade(s.p.id, false);
    if (!ok) {
      missed.add(s.p);
      if (!s.retry) queue.splice(Math.min(at + 3, queue.length), 0, { ...s, retry: true });
    }
  };
  const next = () => { stopAll(); at++; at < queue.length ? draw() : end([...missed]); };

  function draw() {
    const s = queue[at];
    const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'Progress', 'aria-valuemin': 0, 'aria-valuemax': queue.length, 'aria-valuenow': at }, h('span', { style: `width:${(at / queue.length) * 100}%` }));
    const body = s.kind === 'meet' ? meet(s) : s.kind === 'recall' ? recall(s) : s.kind === 'build' ? build(s) : choose(s);
    root.replaceChildren(
      h('header', { class: 'session-top' },
        h('a', { class: 'iconbtn', href: '#/learn', 'aria-label': 'Leave lesson' }, icon('close')), bar),
      body);
    root.querySelector<HTMLElement>('h1')?.focus();
    window.scrollTo(0, 0);
  }
  const heading = (t: string) => h('h1', { class: 'ask', tabindex: -1 }, t);
  const go = (label = 'Continue') => h('button', { class: 'btn wide', type: 'button', onclick: next }, label);

  function meet(s: Step) {
    if (!known(s.p.id)) grade(s.p.id, false); // enters review from today
    void speak(s.p.kn);
    return h('section', { class: 'step' },
      heading(s.p.en),
      speakerPanel(s.p.kn, { id: s.p.id, also: s.p.also }),
      s.p.note && h('p', { class: 'note' }, s.p.note),
      h('div', { class: 'foot' }, go()));
  }

  function recall(s: Step) {
    const foot = h('div', { class: 'foot' });
    let settled = false;
    const settle = (ok: boolean) => { if (!settled) { settled = true; result(s, ok); } };
    const panel = speakerPanel(s.p.kn, {
      id: s.p.id, also: s.p.also, hidden: true,
      onResult: (_r, passed) => {
        if (passed) { settle(true); foot.replaceChildren(go()); }
        else shown();
      },
    });
    const shown = () => {
      panel.reveal();
      if (settled) { foot.replaceChildren(go()); return; }
      foot.replaceChildren(
        h('button', { class: 'btn', type: 'button', onclick: () => { settle(false); next(); } }, 'Ask me again'),
        h('button', { class: 'btn', type: 'button', onclick: () => { settle(true); next(); } }, 'I had it right'));
    };
    foot.append(h('button', { class: 'btn wide', type: 'button', onclick: () => { shown(); void speak(s.p.kn); } }, 'Show the answer'));
    return h('section', { class: 'step' },
      h('p', { class: 'lead' }, canRecognise() ? 'Say this in Kannada' : 'Say this out loud in Kannada, then check'),
      heading(s.p.en), panel, foot);
  }

  function choose(s: Step) {
    const hear = s.kind === 'hear';
    const others = shuffle(ALL.filter((x) => x.en !== s.p.en && x.kn !== s.p.kn));
    others.sort((a, b) => Number(b.unit === s.p.unit) - Number(a.unit === s.p.unit));
    const options = shuffle([s.p, ...others.slice(0, 2)]);
    const foot = h('div', { class: 'foot' });
    const buttons = options.map((o) => {
      const b = h('button', { class: 'option', type: 'button' },
        hear ? o.en : h('span', { lang: 'kn' }, o.kn), !hear && h('small', null, `${iast(o.kn)} ${ipa(o.kn)}`));
      b.addEventListener('click', () => {
        const ok = o === s.p;
        buttons.forEach((x, i) => { x.disabled = true; if (options[i] === s.p) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        if (!hear || !ok) void speak(s.p.kn);
        result(s, ok);
        foot.replaceChildren(
          h('p', { role: 'status' }, ok ? 'Correct.' : `It's "${hear ? s.p.en : iast(s.p.kn)}". This comes back in a moment.`), go());
      });
      return b;
    });
    if (hear) void speak(s.p.kn);
    const silent = voiceState() === 'missing';
    return h('section', { class: 'step' },
      hear && h('p', { class: 'lead' }, silent ? 'Read it. What does it mean?' : 'Listen. What does it mean?'),
      hear
        ? (silent ? h('h1', { class: 'ask', tabindex: -1, lang: 'kn' }, s.p.kn)
          : h('button', { class: 'bigplay', type: 'button', 'aria-label': 'Play again', onclick: () => speak(s.p.kn) }, icon('play')))
        : heading(s.p.en),
      h('div', { class: 'options' }, ...buttons), foot);
  }

  function build(s: Step) {
    const words = s.p.kn.split(' ');
    const line = h('div', { class: 'line', 'aria-live': 'polite', 'aria-label': 'Your sentence' });
    const bank = h('div', { class: 'bank' });
    const foot = h('div', { class: 'foot' });
    let solved = false, slipped = false;
    const check = () => {
      if (bank.children.length) { foot.replaceChildren(); return; }
      const ok = [...line.children].map((c) => c.getAttribute('data-w')).join(' ') === s.p.kn;
      line.classList.toggle('wrong', !ok);
      if (ok) {
        solved = true;
        line.classList.add('right');
        void speak(s.p.kn);
        result(s, !slipped);
        foot.replaceChildren(h('p', { role: 'status' }, 'Correct.'), go());
      } else {
        slipped = true;
        foot.replaceChildren(h('p', { role: 'status' }, 'Not in that order. Kannada puts the action word last. Tap a word to take it back.'));
      }
    };
    let order = shuffle(words);
    if (order.join(' ') === s.p.kn) order = order.reverse();
    order.forEach((word) => {
      const b = h('button', { class: 'chip', type: 'button', 'data-w': word }, h('span', { lang: 'kn' }, word), h('small', null, `${iast(word)} ${ipa(word)}`));
      b.addEventListener('click', () => {
        if (solved) return;
        (b.parentElement === bank ? line : bank).append(b);
        check();
      });
      bank.append(b);
    });
    return h('section', { class: 'step' }, h('p', { class: 'lead' }, 'Put the words in order'), heading(s.p.en), line, bank, foot);
  }

  draw();
}
