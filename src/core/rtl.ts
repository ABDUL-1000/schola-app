import { Children, isValidElement } from 'react'
import type { ReactNode } from 'react'
import { I18nManager } from 'react-native'
import type { TextStyle } from 'react-native'

/** Right-to-left writing (Arabic, plus Hebrew, Syriac and Thaana) and helpers for mixed text. */
export const RTL_CHARS = '\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF'
const RTL = new RegExp(`[${RTL_CHARS}]`)
const STRONG = new RegExp(`[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF${RTL_CHARS}]`)

export const hasRtl = (s: string | null | undefined) => !!s && RTL.test(s)

/** True when the first real letter is right-to-left (numbers and punctuation don't count). Equations ($…$) are skipped. */
export function startsRtl(s: string | null | undefined): boolean {
  if (!s) return false
  const m = s.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*\$/g, ' ').match(STRONG)
  return !!m && RTL.test(m[0])
}

/** Split text into right-to-left and other pieces, so each can be marked for Word and PDFs. */
export function splitRtl(s: string): Array<{ text: string; rtl: boolean }> {
  // A space just before Arabic belongs to it, so it stays between the two in a right-to-left line.
  const re = new RegExp(`\\s*[${RTL_CHARS}](?:[${RTL_CHARS}\\s\\u0660-\\u0669\\u06F0-\\u06F9.,،؛؟!:()\\-]*[${RTL_CHARS}])?`, 'g')
  const out: Array<{ text: string; rtl: boolean }> = []
  let last = 0
  for (const m of s.matchAll(re)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), rtl: false })
    out.push({ text: m[0], rtl: true })
    last = m.index + m[0].length
  }
  if (last < s.length) out.push({ text: s.slice(last), rtl: false })
  return out
}

// ----- React Native -----

/** The plain text inside some children (strings and numbers only). */
export function textOfChildren(children: ReactNode): string {
  let out = ''
  Children.forEach(children, (ch) => {
    if (typeof ch === 'string' || typeof ch === 'number') out += ch
    else if (isValidElement<{ children?: ReactNode }>(ch)) out += textOfChildren(ch.props.children)
  })
  return out
}

/**
 * Style for text that starts with an Arabic letter, shown on an English screen:
 * right to left, lined up on the right. (When the whole app is in Arabic the
 * layout is already right to left, so nothing is needed.)
 */
export function rtlStyle(s: string | null | undefined): TextStyle | undefined {
  return !I18nManager.isRTL && startsRtl(s) ? RTL_STYLE : undefined
}
const RTL_STYLE: TextStyle = { writingDirection: 'rtl', textAlign: 'right' }

/**
 * For rows of words and equations: whether to lay the row out the other way from the
 * screen, and which margin sits between two pieces.
 */
export function rowFor(s: string | null | undefined) {
  const flip = startsRtl(s) !== I18nManager.isRTL
  return { direction: flip ? ('row-reverse' as const) : ('row' as const), gapSide: flip ? ('marginRight' as const) : ('marginLeft' as const) }
}

/** Mirror a direction icon (chevron, arrow) when the app runs right to left. */
export const flipX = I18nManager.isRTL ? { transform: [{ scaleX: -1 as const }] } : undefined
