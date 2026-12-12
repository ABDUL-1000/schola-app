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
