/**
 * Scientific calculator: the maths and the key logic, with no UI and no network,
 * so it works offline. The same file is used by the webs, the apps and the Exam Centre.
 *
 * Supports + − × ÷, powers, roots, sin/cos/tan and their inverses (degrees or radians),
 * ln, log, factorial, %, π, e, EXP (×10ⁿ), Ans, brackets (missing closing brackets are
 * added) and implicit multiplication (2π, 3(4+1), 2sin30).
 */

export type Angle = 'DEG' | 'RAD'

/** One key press in the expression: what is shown and what is worked out. */
export interface Tok {
  d: string
  v: string
}

export interface CalcHistoryItem {
  expr: string
  result: string
}

export interface CalcState {
  toks: Tok[]
  /** The answer, shown after "=". */
  shown: string | null
  error: string | null
  ans: number
  angle: Angle
  /** "2nd" is on: the next key uses its second function. */
  second: boolean
  /** The last key was "=": a number starts afresh, an operator carries on from Ans. */
  done: boolean
  history: CalcHistoryItem[]
}

export type KeyKind = 'num' | 'op' | 'fn' | 'ctl' | 'eq'

export interface CalcKey {
  id: string
  label: string
  /** Label with "2nd" on. */
  alt?: string
  kind: KeyKind
}

class CalcError extends Error {}

const t = (d: string, v: string = d): Tok => ({ d, v })

/** What each key adds: [normal, with 2nd]. */
const INSERT: Record<string, [Tok, Tok?]> = {
  '0': [t('0')], '1': [t('1')], '2': [t('2')], '3': [t('3')], '4': [t('4')],
  '5': [t('5')], '6': [t('6')], '7': [t('7')], '8': [t('8')], '9': [t('9')],
  dot: [t('.')],
  open: [t('(')],
  close: [t(')')],
  add: [t('+')],
  sub: [t('−', '-')],
  mul: [t('×', '*')],
  div: [t('÷', '/')],
  pow: [t('^')],
  sin: [t('sin(', 'sin('), t('sin⁻¹(', 'asin(')],
  cos: [t('cos(', 'cos('), t('cos⁻¹(', 'acos(')],
  tan: [t('tan(', 'tan('), t('tan⁻¹(', 'atan(')],
  ln: [t('ln(', 'ln('), t('e^(', 'e^(')],
  log: [t('log(', 'log('), t('10^(', '10^(')],
  sqrt: [t('√(', 'sqrt('), t('∛(', 'cbrt(')],
  sq: [t('²', '^2'), t('³', '^3')],
  fact: [t('!'), t('⁻¹', '^(-1)')],
  pi: [t('π', 'pi')],
  e: [t('e')],
  exp: [t('E')],
  ans: [t('Ans', 'ans'), t('%')],
}

/** Keys that carry on from the last answer when pressed straight after "=". */
const CARRY_ON = new Set(['add', 'sub', 'mul', 'div', 'pow', 'sq', 'fact'])

/** 7 rows of 5. */
export const CALC_KEYS: CalcKey[] = [
  { id: '2nd', label: '2nd', kind: 'ctl' },
  { id: 'angle', label: 'DEG', kind: 'ctl' },
  { id: 'open', label: '(', kind: 'fn' },
  { id: 'close', label: ')', kind: 'fn' },
  { id: 'ac', label: 'AC', kind: 'ctl' },

  { id: 'sin', label: 'sin', alt: 'sin⁻¹', kind: 'fn' },
  { id: 'cos', label: 'cos', alt: 'cos⁻¹', kind: 'fn' },
  { id: 'tan', label: 'tan', alt: 'tan⁻¹', kind: 'fn' },
  { id: 'pow', label: 'xʸ', kind: 'fn' },
  { id: 'back', label: '⌫', kind: 'ctl' },

  { id: 'ln', label: 'ln', alt: 'eˣ', kind: 'fn' },
  { id: 'log', label: 'log', alt: '10ˣ', kind: 'fn' },
  { id: 'sqrt', label: '√', alt: '∛', kind: 'fn' },
  { id: 'sq', label: 'x²', alt: 'x³', kind: 'fn' },
  { id: 'div', label: '÷', kind: 'op' },

  { id: 'pi', label: 'π', kind: 'fn' },
  { id: '7', label: '7', kind: 'num' },
  { id: '8', label: '8', kind: 'num' },
  { id: '9', label: '9', kind: 'num' },
  { id: 'mul', label: '×', kind: 'op' },

  { id: 'e', label: 'e', kind: 'fn' },
  { id: '4', label: '4', kind: 'num' },
  { id: '5', label: '5', kind: 'num' },
  { id: '6', label: '6', kind: 'num' },
  { id: 'sub', label: '−', kind: 'op' },

  { id: 'fact', label: 'x!', alt: 'x⁻¹', kind: 'fn' },
  { id: '1', label: '1', kind: 'num' },
  { id: '2', label: '2', kind: 'num' },
  { id: '3', label: '3', kind: 'num' },
  { id: 'add', label: '+', kind: 'op' },

  { id: 'ans', label: 'Ans', alt: '%', kind: 'fn' },
  { id: '0', label: '0', kind: 'num' },
  { id: 'dot', label: '.', kind: 'num' },
  { id: 'exp', label: 'EXP', kind: 'fn' },
  { id: '=', label: '=', kind: 'eq' },
]

/** The label a key shows now (2nd and the angle mode change some). */
export function keyLabel(k: CalcKey, s: CalcState): string {
  if (k.id === 'angle') return s.angle
  return s.second && k.alt ? k.alt : k.label
}

/** A physical keyboard key → calculator key id (null: not ours). */
export function keyFromKeyboard(key: string): string | null {
  if (/^[0-9]$/.test(key)) return key
  const map: Record<string, string> = {
    '.': 'dot', ',': 'dot', '+': 'add', '-': 'sub', '*': 'mul', x: 'mul', '/': 'div', '^': 'pow',
    '(': 'open', ')': 'close', '!': 'fact', e: 'e', p: 'pi', Enter: '=', '=': '=',
    Backspace: 'back', Escape: 'ac', Delete: 'ac',
  }
  return map[key] ?? null
}

export function initCalc(angle: Angle = 'DEG'): CalcState {
  return { toks: [], shown: null, error: null, ans: 0, angle, second: false, done: false, history: [] }
}

export const exprText = (toks: Tok[]) => toks.map((x) => x.d).join('')

/** The sum as typed, with any missing closing brackets added (for the history). */
const closedText = (toks: Tok[]) => {
  const text = exprText(toks)
  const open = (text.match(/\(/g) ?? []).length - (text.match(/\)/g) ?? []).length
  return text + ')'.repeat(Math.max(0, open))
}

const MAX_TOKS = 200

export function pressKey(s: CalcState, id: string): CalcState {
  switch (id) {
    case '2nd':
      return { ...s, second: !s.second }
    case 'angle':
      return { ...s, angle: s.angle === 'DEG' ? 'RAD' : 'DEG', done: false, shown: null }
    case 'ac':
      return { ...s, toks: [], shown: null, error: null, done: false, second: false }
    case 'back':
      if (s.done || s.error) return { ...s, shown: null, error: null, done: false }
      return { ...s, toks: s.toks.slice(0, -1) }
    case '=': {
      if (!s.toks.length) return s
      try {
        const value = evaluate(s.toks.map((x) => x.v).join(''), s.angle, s.ans)
        const result = formatNumber(value)
        const history = [{ expr: closedText(s.toks), result }, ...s.history].slice(0, 20)
        return { ...s, ans: value, shown: result, error: null, done: true, second: false, history }
      } catch (e) {
        return { ...s, error: e instanceof CalcError ? e.message : 'Math error', shown: null, done: false, second: false }
      }
    }
  }
  const ins = INSERT[id] as [Tok, Tok?] | undefined
  if (!ins) return s
  const tok = (s.second && ins[1]) || ins[0]
  const base = s.done ? (CARRY_ON.has(id) ? [t('Ans', 'ans')] : []) : s.toks
  if (base.length >= MAX_TOKS) return s
  return { ...s, toks: [...base, tok], shown: null, error: null, done: false, second: false }
}

/** Start a new sum from a past answer. */
export function reuseHistory(s: CalcState, item: CalcHistoryItem): CalcState {
  return { ...s, toks: [t(item.result)], shown: null, error: null, done: false, second: false }
}

/** The answer so far while typing ('' when there is nothing worth showing yet). */
export function preview(s: CalcState): string {
  if (s.done || !s.toks.length) return ''
  const src = s.toks.map((x) => x.v).join('')
  if (/^[\d.]+$/.test(src)) return ''
  try {
    return formatNumber(evaluate(src, s.angle, s.ans))
  } catch {
    return ''
  }
}

/* ── Formatting ───────────────────────────────────────────────────────── */

const trimZeros = (m: string) => (m.includes('.') ? m.replace(/\.?0+$/, '') : m)

/** Up to 10 significant figures; very big or small numbers as 1.5E12. */
export function formatNumber(v: number): string {
  if (!Number.isFinite(v)) throw new CalcError('Math error')
  if (v === 0) return '0'
  const abs = Math.abs(v)
  if (abs >= 1e10 || abs < 1e-6) {
    const [m, e] = v.toExponential(9).split('e')
    return `${trimZeros(m)}E${Number(e)}`
  }
  return String(Number(v.toPrecision(10)))
}

/* ── Evaluation ───────────────────────────────────────────────────────── */

type Lex = { k: 'num'; n: number } | { k: 'id'; s: string } | { k: 'op'; s: string }

function lex(src: string): Lex[] {
  const out: Lex[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (c === ' ') {
      i++
      continue
    }
    const num = /^(\d+\.?\d*|\.\d+)(E[-+]?\d+)?/.exec(src.slice(i))
    if (num) {
      if (src[i + num[0].length] === 'E') throw new CalcError('Finish the EXP number')
      out.push({ k: 'num', n: Number(num[0]) })
      i += num[0].length
      continue
    }
    if (c === 'E') throw new CalcError('EXP needs a number before it')
    const word = /^(asin|acos|atan|sin|cos|tan|sqrt|cbrt|log|ln|pi|ans|e)/.exec(src.slice(i))
    if (word) {
      out.push({ k: 'id', s: word[0] })
      i += word[0].length
      continue
    }
    if ('+-*/^!%()'.includes(c)) {
      out.push({ k: 'op', s: c })
      i++
      continue
    }
    throw new CalcError('Syntax error')
  }
  return out
}

const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-9

function factorial(x: number): number {
  if (x < 0 || !isInt(x)) throw new CalcError('x! needs a whole number, 0 or more')
  const n = Math.round(x)
  if (n > 170) throw new CalcError('Number too big')
  let r = 1
  for (let k = 2; k <= n; k++) r *= k
  return r
}

/** Trig in degrees gives exact 0 (and refuses tan 90) instead of 1.2E-16. */
function trig(fn: 'sin' | 'cos' | 'tan', x: number, angle: Angle): number {
  if (angle === 'DEG') {
    const m = ((x % 360) + 360) % 360
    if (fn === 'sin' && isInt(m / 180)) return 0
    if (fn === 'cos' && isInt((m - 90) / 180)) return 0
    if (fn === 'tan') {
      if (isInt(m / 180)) return 0
      if (isInt((m - 90) / 180)) throw new CalcError('tan is undefined here')
    }
  }
  const r = angle === 'DEG' ? (x * Math.PI) / 180 : x
  const v = fn === 'sin' ? Math.sin(r) : fn === 'cos' ? Math.cos(r) : Math.tan(r)
  // sin π and cos π/2 come out as 1.2E-16 in floating point: call it 0.
  return Math.abs(v) < 1e-15 ? 0 : v
}

function inverse(fn: 'asin' | 'acos' | 'atan', x: number, angle: Angle): number {
  if (fn !== 'atan' && (x < -1 || x > 1)) throw new CalcError(`${fn === 'asin' ? 'sin⁻¹' : 'cos⁻¹'} needs a number from −1 to 1`)
  const r = fn === 'asin' ? Math.asin(x) : fn === 'acos' ? Math.acos(x) : Math.atan(x)
  return angle === 'DEG' ? (r * 180) / Math.PI : r
}

function applyFn(name: string, x: number, angle: Angle): number {
  switch (name) {
    case 'sin':
    case 'cos':
    case 'tan':
      return trig(name, x, angle)
    case 'asin':
    case 'acos':
    case 'atan':
      return inverse(name, x, angle)
    case 'ln':
      if (x <= 0) throw new CalcError('ln needs a number above 0')
      return Math.log(x)
    case 'log':
      if (x <= 0) throw new CalcError('log needs a number above 0')
      return Math.log10(x)
    case 'sqrt':
      if (x < 0) throw new CalcError('√ needs a number, 0 or more')
      return Math.sqrt(x)
    case 'cbrt':
      return Math.cbrt(x)
  }
  throw new CalcError('Syntax error')
}

/** Works out an expression written with + - * / ^ ! % ( ), numbers, functions, pi, e and ans. */
export function evaluate(src: string, angle: Angle = 'DEG', ans = 0): number {
  const opens = (src.match(/\(/g) ?? []).length - (src.match(/\)/g) ?? []).length
  const toks = lex(src + ')'.repeat(Math.max(0, opens)))
  let p = 0
  const peek = (): Lex | undefined => toks[p]
  const isOp = (s: string) => {
    const x = peek()
    return !!x && x.k === 'op' && x.s === s
  }
  /** Can the next token start a value? (for 2π, 3(4), 2sin30) */
  const startsValue = () => {
    const x = peek()
    return !!x && (x.k !== 'op' || x.s === '(')
  }

  const expr = (): number => {
    let v = term()
    while (isOp('+') || isOp('-')) {
      const op = (toks[p++] as { s: string }).s
      const r = term()
      v = op === '+' ? v + r : v - r
    }
    return v
  }
  const term = (): number => {
    let v = unary()
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = (toks[p++] as { s: string }).s
        const r = unary()
        if (op === '/' && r === 0) throw new CalcError("Can't divide by 0")
        v = op === '*' ? v * r : v / r
      } else if (startsValue()) {
        v *= power()
      } else return v
    }
  }
  const unary = (): number => {
    if (isOp('-')) {
      p++
      return -unary()
    }
    if (isOp('+')) {
      p++
      return unary()
    }
    return power()
  }
  const power = (): number => {
    const base = postfix()
    if (isOp('^')) {
      p++
      const ex = unary()
      const v = Math.pow(base, ex)
      if (Number.isNaN(v)) throw new CalcError('Math error')
      return v
    }
    return base
  }
  const postfix = (): number => {
    let v = primary()
    while (isOp('!') || isOp('%')) {
      v = (toks[p++] as { s: string }).s === '!' ? factorial(v) : v / 100
    }
    return v
  }
  const primary = (): number => {
    const x = toks[p++] as Lex | undefined
    if (!x) throw new CalcError('Syntax error')
    if (x.k === 'num') return x.n
    if (x.k === 'op') {
      if (x.s !== '(') throw new CalcError('Syntax error')
      if (isOp(')')) throw new CalcError('Empty brackets')
      const v = expr()
      if (!isOp(')')) throw new CalcError('Syntax error')
      p++
      return v
    }
    if (x.s === 'pi') return Math.PI
    if (x.s === 'e') return Math.E
    if (x.s === 'ans') return ans
    if (!isOp('(')) throw new CalcError('Syntax error')
    p++
    const arg = expr()
    if (!isOp(')')) throw new CalcError('Syntax error')
    p++
    return applyFn(x.s, arg, angle)
  }

  const v = expr()
  if (p < toks.length) throw new CalcError('Syntax error')
  if (!Number.isFinite(v)) throw new CalcError('Math error')
  return v
}
