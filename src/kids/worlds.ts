import type { Tone } from './theme'
import type { MascotName } from './mascots'

/**
 * The worlds on the Kids map. Each world is one learning area, with its own guide
 * (mascot), colours and scenery. Lessons will be grouped into units inside a world
 * (Phase 1 stores them on the server; this is the fixed list of worlds).
 */
export interface World {
  key: WorldKey
  name: string
  /** What the child learns here, said by the guide when the world opens. */
  intro: string
  /** Who teaches here. */
  guide: MascotName
  tone: Tone
  /** Sky at the top of the map, and the ground the path is drawn on. */
  sky: [string, string]
  ground: string
  /** Little things drawn along the path. */
  scenery: Scenery
  /** Rough age range, shown to parents. */
  ages: string
}

export type WorldKey = 'sounds' | 'numbers' | 'words' | 'stories'
export type Scenery = 'trees' | 'palms' | 'houses' | 'waves'

export const WORLDS: World[] = [
  {
    key: 'sounds',
    name: 'Sound Forest',
    intro: "Hello! I'm Tobi. Let's learn the sounds that letters make!",
    guide: 'tobi',
    tone: 'leaf',
    sky: ['#9BE15D', '#E6FFB8'],
    ground: '#7BC74D',
    scenery: 'trees',
    ages: '3+',
  },
  {
    key: 'numbers',
    name: 'Number Island',
    intro: "I'm Kiki! Let's count mangoes, coconuts and fishes!",
    guide: 'kiki',
    tone: 'ocean',
    sky: ['#6FD3FF', '#D8F4FF'],
    ground: '#F7D98B',
    scenery: 'palms',
    ages: '3+',
  },
  {
    key: 'words',
    name: 'Word Town',
    intro: "Let's put sounds together to read real words, like c-a-t, cat!",
    guide: 'tobi',
    tone: 'coral',
    sky: ['#FFB199', '#FFE8DC'],
    ground: '#F3C69B',
    scenery: 'houses',
    ages: '4+',
  },
  {
    key: 'stories',
    name: 'Story River',
    intro: "I'm Ada the owl. Come and read wonderful stories with me!",
    guide: 'ada',
    tone: 'grape',
    sky: ['#B9A2FF', '#EEE6FF'],
    ground: '#8FD3F5',
    scenery: 'waves',
    ages: '4+',
  },
]

export const worldByKey = (k: string | undefined) => WORLDS.find((w) => w.key === k) ?? WORLDS[0]
