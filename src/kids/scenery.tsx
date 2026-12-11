import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg'
import type { Scenery } from './worlds'

/** Small decorations along the map path, one style per world. `variant` mixes them up a little. */
export function SceneryItem({ kind, size = 70, variant = 0 }: { kind: Scenery; size?: number; variant?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {kind === 'trees' ? <Tree v={variant} /> : kind === 'palms' ? <Palm v={variant} /> : kind === 'houses' ? <House v={variant} /> : <Waves v={variant} />}
    </Svg>
  )
}

const shadow = <Ellipse cx={50} cy={94} rx={26} ry={5} fill="#000" opacity={0.12} />

function Tree({ v }: { v: number }) {
  const leaf = ['#3FA34D', '#4CB85C', '#2E8B3E'][v % 3]
  return (
    <G>
      {shadow}
      <Rect x={44} y={58} width={12} height={34} rx={4} fill="#8B5A2B" />
      <Circle cx={50} cy={44} r={30} fill={leaf} />
      <Circle cx={36} cy={54} r={18} fill={leaf} />
      <Circle cx={64} cy={54} r={18} fill={leaf} />
      <Circle cx={40} cy={32} r={9} fill="#FFFFFF" opacity={0.2} />
      {v % 2 === 0 ? <Circle cx={60} cy={40} r={5} fill="#FF6B6B" /> : null}
    </G>
  )
}

function Palm({ v }: { v: number }) {
  return (
    <G>
      {shadow}
      <Path d={`M 50 92 Q ${v % 2 ? 58 : 42} 60 50 32`} stroke="#A0682E" strokeWidth={8} strokeLinecap="round" fill="none" />
      {[-60, -20, 20, 60, 180].map((a, i) => (
        <Path key={i} d="M 50 32 Q 70 22 86 34" stroke="#3FA34D" strokeWidth={9} strokeLinecap="round" fill="none" transform={`rotate(${a} 50 32)`} />
      ))}
      <Circle cx={46} cy={38} r={5} fill="#7A4A1D" />
      <Circle cx={55} cy={39} r={5} fill="#7A4A1D" />
    </G>
  )
}

function House({ v }: { v: number }) {
  const wall = ['#FFF1C1', '#FFD6E0', '#D6F0FF'][v % 3]
  const roof = ['#FF6B6B', '#9B6BFF', '#1CB0F6'][v % 3]
  return (
    <G>
      {shadow}
      <Rect x={22} y={46} width={56} height={46} rx={4} fill={wall} />
      <Path d="M 14 50 L 50 18 L 86 50 Z" fill={roof} />
      <Rect x={42} y={66} width={16} height={26} rx={3} fill="#8B5A2B" />
      <Rect x={28} y={56} width={12} height={12} rx={2} fill="#7FD4FF" />
      <Rect x={60} y={56} width={12} height={12} rx={2} fill="#7FD4FF" />
    </G>
  )
}

function Waves({ v }: { v: number }) {
  return (
    <G>
      {v % 2 === 0 ? (
        // A lily pad with a flower
        <G>
          <Ellipse cx={50} cy={70} rx={32} ry={14} fill="#3FA34D" />
          <Path d="M 50 70 L 82 66" stroke="#8FD3F5" strokeWidth={4} />
          <Circle cx={44} cy={62} r={8} fill="#FF8FC8" />
          <Circle cx={44} cy={62} r={3} fill="#FFD23F" />
        </G>
      ) : (
        <G>
          <Path d="M 8 60 Q 20 48 32 60 T 56 60 T 80 60 T 96 58" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.8} />
          <Path d="M 18 78 Q 30 66 42 78 T 66 78 T 90 78" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.6} />
        </G>
      )}
    </G>
  )
}
