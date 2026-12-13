import { Fragment } from 'react'
import { View } from 'react-native'
import { Txt, useColors } from '@/core/ui'
import { radius, space } from '@/core/theme'

/**
 * A small Markdown renderer for AI replies and solutions: headings, bullet and numbered
 * lists, **bold**, *italic*, `code` and ``` code blocks ```. Anything else shows as text.
 */
export function Markdown({ text, color }: { text: string; color?: string }) {
  const c = useColors()
  const blocks: { kind: 'code' | 'line'; text: string }[] = []
  let code: string[] | null = null
  for (const line of (text || '').replace(/\r/g, '').split('\n')) {
    if (line.trim().startsWith('```')) {
      if (code) {
        blocks.push({ kind: 'code', text: code.join('\n') })
        code = null
      } else code = []
    } else if (code) code.push(line)
    else blocks.push({ kind: 'line', text: line })
  }
  if (code) blocks.push({ kind: 'code', text: code.join('\n') })

  return (
    <View style={{ gap: 6 }}>
      {blocks.map((b, i) => {
        if (b.kind === 'code')
          return (
            <View key={i} style={{ backgroundColor: c.appBg, borderRadius: radius.sm, padding: space(2.5) }}>
              <Txt variant="small" style={{ fontFamily: 'monospace', color: color ?? c.text }}>
                {b.text}
              </Txt>
            </View>
          )
        const line = b.text
        if (!line.trim()) return null
        const h = /^(#{1,4})\s+(.*)$/.exec(line)
        if (h)
          return (
            <Txt key={i} weight="semibold" variant={h[1].length <= 2 ? 'subtitle' : 'body'} style={{ color, marginTop: 4 }}>
              <Inline text={h[2]} color={color} />
            </Txt>
          )
        const li = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(line)
        if (li)
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 6, paddingLeft: Math.min(3, Math.floor(li[1].length / 2)) * 12 }}>
              <Txt style={{ color }}>{/\d/.test(li[2]) ? li[2] : '•'}</Txt>
              <Txt style={{ flex: 1, color }}>
                <Inline text={li[3]} color={color} />
              </Txt>
            </View>
          )
        return (
          <Txt key={i} style={{ color }}>
            <Inline text={line.replace(/^>\s?/, '')} color={color} />
          </Txt>
        )
      })}
    </View>
  )
}

/** **bold**, *italic* and `code` inside one line. */
function Inline({ text, color }: { text: string; color?: string }) {
  const c = useColors()
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') && p.length > 4 ? (
          <Txt key={i} weight="semibold" style={{ color }}>
            {p.slice(2, -2)}
          </Txt>
        ) : p.startsWith('`') && p.endsWith('`') && p.length > 2 ? (
          <Txt key={i} style={{ fontFamily: 'monospace', backgroundColor: c.appBg, color }}>
            {p.slice(1, -1)}
          </Txt>
        ) : p.startsWith('*') && p.endsWith('*') && p.length > 2 ? (
          <Txt key={i} style={{ fontStyle: 'italic', color }}>
            {p.slice(1, -1)}
          </Txt>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  )
}
