/* eslint-disable @typescript-eslint/array-type -- this file is copied word-for-word between the app and the website, whose lint styles differ. */
/**
 * Schola Learn lesson rules, shared word-for-word by the app (schola-app/src/kids/engine.ts)
 * and the parent website (schola-guardian-web/src/components/learn/engine.ts). Change both together.
 *
 *  - Each answer step gives the child 3 tries: 1st wrong → "try again", 2nd wrong → a hint,
 *    3rd wrong → the answer is shown and the child taps it. Nobody gets stuck.
 *  - Score: right first time = 1, right after a retry = 0.6, shown the answer = 0.
 *  - Stars (same as the server): 70%+ = 1 (lesson passed), 85%+ = 2, 95%+ = 3.
 */

export interface Choice {
  label?: string;
  image?: string;
  sound?: string;
}
export type Step =
  | { id: string; type: 'say'; text: string; show?: string; image?: string }
  | { id: string; type: 'choose'; prompt: string; show?: string; image?: string; choices: Array<Choice>; answer: number; hint?: string; skill?: string }
  | { id: string; type: 'match'; prompt: string; pairs: Array<{ left: string; right: string }>; skill?: string }
  | { id: string; type: 'trace'; prompt: string; letter: string; skill?: string }
  | { id: string; type: 'build'; prompt: string; word: string; extra?: string; skill?: string }
  | { id: string; type: 'speak'; prompt: string; expect: string; image?: string; skill?: string }
  | { id: string; type: 'quiz'; question: string; options: Array<string>; answer: number; explain?: string; skill?: string }
  | { id: string; type: 'note'; title?: string; body: string; image?: string }
  | { id: string; type: 'page'; text: string; image?: string };

export interface PlayableLesson {
  id: string;
  title: string;
  kind: 'LESSON' | 'STORY' | 'REVIEW';
  minutes: number;
  version: number;
  course: { id: string; title: string; world: string | null; guide: string | null };
  steps: Array<Step>;
  /** Spoken text → audio link (or a downloaded file on the phone). */
  audio: Record<string, string>;
  /** The server can score the child's speech (Azure). If not, the device listens. */
  scoring?: boolean;
}

/** How a step went: right first time, right after a retry, answer shown, or nothing to answer. */
export type Outcome = 'first' | 'retry' | 'shown' | 'none';

/** Steps the child answers (the rest are just watched or read). */
// Tracing and speaking are practice (checked loosely), so they don't change the score.
export const ANSWERED: Array<Step['type']> = ['choose', 'match', 'build', 'quiz'];
export const isAnswered = (s: Step) => ANSWERED.includes(s.type);

/** Tries before the answer is shown. */
export const MAX_TRIES = 3;

/** What happens after a wrong try (tries = wrong tries so far, including this one). */
export function afterWrong(tries: number): 'again' | 'hint' | 'show' {
  return tries >= MAX_TRIES ? 'show' : tries === MAX_TRIES - 1 ? 'hint' : 'again';
}

export function outcomeFor(wrongTries: number, shown: boolean): Outcome {
  return shown ? 'shown' : wrongTries === 0 ? 'first' : 'retry';
}

/** Score 0–100 for a played lesson. A lesson with nothing to answer scores 100. */
export function scoreOf(outcomes: Array<Outcome>): number {
  const counted = outcomes.filter((o) => o !== 'none');
  if (!counted.length) return 100;
  const points = counted.reduce((t, o) => t + (o === 'first' ? 1 : o === 'retry' ? 0.6 : 0), 0);
  return Math.round((points / counted.length) * 100);
}

export const starsFor = (score: number) => (score >= 95 ? 3 : score >= 85 ? 2 : score >= 70 ? 1 : 0);

/** Skills to send with the result: missed (not right first time) and correct (right first time). */
export function skillsOf(steps: Array<Step>, outcomes: Array<Outcome>) {
  const missed = new Set<string>();
  const correct = new Set<string>();
  steps.forEach((s, i) => {
    const skill = 'skill' in s ? s.skill : undefined;
    const o = itemAt(outcomes, i);
    if (!skill || !o || o === 'none') return;
    if (o === 'first') correct.add(skill);
    else missed.add(skill);
  });
  return { missed: [...missed], correct: [...correct].filter((s) => !missed.has(s)) };
}

/** A skill tag in words for parents' reports: "sound:s" → 'The "s" sound'. */
export function skillLabel(skill: string) {
  const at = skill.indexOf(':');
  const kind = at < 0 ? skill : skill.slice(0, at);
  const v = at < 0 ? '' : skill.slice(at + 1);
  if (!v) return kind.charAt(0).toUpperCase() + kind.slice(1).replace(/[-_]/g, ' ');
  switch (kind) {
    case 'sound':
      return `The "${v}" sound`;
    case 'letter':
      return `Letter ${v.toUpperCase()}${v.toLowerCase() !== v.toUpperCase() ? ` ${v.toLowerCase()}` : ''}`;
    case 'word':
      return `Reading "${v}"`;
    case 'count':
      return `Counting to ${v}`;
    case 'family':
      return `Words ending in -${v}`;
    case 'number':
      return `Number ${v}`;
    case 'shape':
      return `The ${v} shape`;
    case 'colour':
    case 'color':
      return `The colour ${v}`;
    default:
      return `${kind.charAt(0).toUpperCase() + kind.slice(1)}: ${v}`.replace(/[-_]/g, ' ');
  }
}

/** A list item that may not be there (past the end). */
export const itemAt = <T,>(list: ReadonlyArray<T>, i: number): T | undefined => (i >= 0 && i < list.length ? list[i] : undefined);

const pick = <T,>(list: Array<T>) => list[Math.floor(Math.random() * list.length)];

/** What the guide says. Rotated so it doesn't get boring. */
export const say = {
  praise: () => pick(['Well done!', 'Yay! You got it!', 'Super star!', 'Brilliant!', 'Great job!', 'You are so clever!', 'Correct! Well done!']),
  tryAgain: () => pick(['Oops! Try again.', 'Not quite. Have another go!', 'Almost! Try again.']),
  hint: () => pick(['Listen carefully…', 'Here is a little help.', 'Look closely…']),
  shown: () => pick(["Here it is! Tap it with me.", "Let's do it together. Tap this one!"]),
  idle: () => pick(['Your turn!', 'Can you do it?', 'Have a go!']),
  finish: (stars: number) => (stars >= 3 ? 'Amazing! Three stars!' : stars === 2 ? 'Great work! Two stars!' : stars === 1 ? 'Well done! You finished!' : "Good try! Let's practise this again."),
};

/** Mix up a list (answer tiles, match pairs). Never returns the same order for 2+ items. */
export function shuffle<T>(list: Array<T>): Array<T> {
  if (list.length < 2) return [...list];
  for (let attempt = 0; attempt < 5; attempt++) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.some((x, i) => x !== list[i])) return out;
  }
  return [...list].reverse();
}

/** Letter tiles for a "build the word" step: the word's letters plus any extra letters, mixed. */
export const buildTiles = (word: string, extra?: string) => shuffle((word + (extra ?? '')).split('').map((ch, i) => ({ id: `${i}-${ch}`, ch })));

/** A unique id for a played lesson, so the server never counts it twice (offline uploads retry). */
export const newClientId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Is this an emoji/word to draw as text, or a picture link? */
export const isPictureLink = (s?: string) => !!s && /^(https?:|file:)/.test(s);

/** Words of a story page, for highlighting as they're read. */
export const wordsOf = (text: string) => text.split(/(\s+)/).filter((w) => w.length > 0);

// ── Listening ("say it" steps) ───────────────────────────
/** What the listening found: Azure's score, the device's guesses, or nothing usable. */
export type Hearing =
  | { by: 'azure'; status: 'ok' | 'quiet'; heard: string; score: number }
  | { by: 'device'; guesses: Array<string> }
  | { by: 'none' };
export type SpeechVerdict = 'great' | 'close' | 'miss' | 'quiet';

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
/** Lower case, letters and numbers only; "3" → "three" (recognizers often write numbers as digits). */
const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\b\d+\b/g, (d) => NUMBER_WORDS[Number(d)] ?? d)
    .replace(/\s+/g, ' ')
    .trim();
/** "sss" → "s", "mmm" → "m": a held sound is the same as the letter sound. */
const squash = (s: string) => s.replace(/(.)\1+/g, '$1');

/** 0–1: how alike two words are (1 = the same). */
export function likeness(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return 1 - row[b.length] / Math.max(a.length, b.length);
}

/**
 * Was it said well enough? Kind on purpose: young children, local accents, cheap mics.
 *  - Azure: a pronunciation score 0–100 (short sounds are marked more gently).
 *  - Device: its best guesses of the words heard, compared with what was expected.
 */
export function judgeSpeech(expect: string, h: Hearing): SpeechVerdict {
  const want = plain(expect);
  const short = squash(want.replace(/ /g, '')).length <= 2; // a letter sound like "sss"
  if (h.by === 'none') return 'miss';
  if (h.by === 'azure') {
    if (h.status === 'quiet') return 'quiet';
    const [great, close] = short ? [55, 30] : [70, 45];
    return h.score >= great ? 'great' : h.score >= close ? 'close' : 'miss';
  }
  if (!h.guesses.length) return 'quiet';
  let best = 0;
  for (const g of h.guesses.map(plain)) {
    if (!g) continue;
    if (` ${g} `.includes(` ${want} `)) return 'great';
    // A held letter sound often comes back as a word starting with it ("sss" → "s", "yes", "sea").
    if (short && g.split(' ').some((w) => squash(w) === squash(want) || w.startsWith(squash(want)))) return 'great';
    best = Math.max(best, likeness(squash(g), squash(want)), ...g.split(' ').map((w) => likeness(w, want)));
  }
  return best >= 0.75 ? 'great' : best >= 0.5 ? 'close' : 'miss';
}

/** What the guide says after a try. */
export const sayHeard = {
  great: () => pick(['Wonderful! I heard you!', 'Yes! You said it!', 'Great talking!', 'Lovely! Well said!']),
  close: () => pick(['Nearly! Listen and try again.', 'So close! Say it once more.']),
  miss: () => pick(["Hmm, I didn't quite get that. Listen and try again.", "Let's try that again. Listen first."]),
  quiet: () => pick(["I couldn't hear you. Say it a little louder!", 'Say it nice and loud!']),
  together: () => pick(["Let's say it together!", 'Say it with me, then tap the button.']),
};
