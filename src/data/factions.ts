import type { UnitId } from './units'

export interface Faction {
  id: string
  name: string
  emoji: string
  units: readonly UnitId[]
}

export const FACTIONS = {
  castle: {
    id: 'castle',
    name: 'Castle',
    emoji: '🏰',
    units: ['swordsman', 'archer', 'knight', 'mage', 'dragon'],
  },
  necropolis: {
    id: 'necropolis',
    name: 'Necropolis',
    emoji: '⚰️',
    units: ['skeleton', 'zombie', 'ghost', 'vampire', 'lich'],
  },
} as const satisfies Record<string, Faction>
