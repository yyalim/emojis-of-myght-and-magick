import type { BattleState, Hex, Side, Stack, UnitDef } from '../types'

/** Small, round-numbered units so expected values are easy to check by hand. */
export const testUnits: Record<string, UnitDef> = {
  footman: {
    id: 'footman',
    name: 'Footman',
    emoji: '🗡️',
    faction: 'test',
    hp: 10,
    attack: 5,
    defense: 5,
    damage: { min: 2, max: 4 },
    speed: 4,
    ranged: false,
  },
  archer: {
    id: 'archer',
    name: 'Archer',
    emoji: '🏹',
    faction: 'test',
    hp: 10,
    attack: 5,
    defense: 3,
    damage: { min: 2, max: 2 },
    speed: 4,
    ranged: true,
    shots: 2,
  },
  bat: {
    id: 'bat',
    name: 'Bat',
    emoji: '🦇',
    faction: 'test',
    hp: 20,
    attack: 8,
    defense: 6,
    damage: { min: 5, max: 5 },
    speed: 6,
    ranged: false,
    abilities: ['flying', 'noRetaliation'],
  },
  slug: {
    id: 'slug',
    name: 'Slug',
    emoji: '🐌',
    faction: 'test',
    hp: 30,
    attack: 5,
    defense: 5,
    damage: { min: 1, max: 1 },
    speed: 2,
    ranged: false,
  },
}

export interface StackSpec {
  id: string
  unitId: string
  side: Side
  pos: Hex
  count?: number
  slot?: number
}

/** Builds a battle state directly from stack specs, with an empty queue. */
export function makeState(specs: StackSpec[], seed = 1): BattleState {
  const stacks: Stack[] = specs.map((s, i) => {
    const unit = testUnits[s.unitId]!
    return {
      id: s.id,
      unitId: s.unitId,
      side: s.side,
      slot: s.slot ?? i,
      count: s.count ?? 10,
      topHp: unit.hp,
      pos: s.pos,
      shotsLeft: unit.shots ?? 0,
      retaliatedThisRound: false,
      defending: false,
      waited: false,
    }
  })
  return {
    config: { cols: 11, rows: 9 },
    units: testUnits,
    stacks,
    round: 1,
    queue: stacks.map(s => s.id),
    winner: null,
    log: [],
    rngState: seed,
  }
}
