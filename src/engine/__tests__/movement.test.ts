import { describe, expect, it } from 'vitest'
import { distance, hexKey } from '../hex'
import { canReach, reachableHexes, reachableMap } from '../movement'
import { makeState } from './fixtures'

describe('movement range', () => {
  it('reaches every hex within speed on an open board', () => {
    const state = makeState([{ id: 'A1', unitId: 'slug', side: 'attacker', pos: { col: 5, row: 4 } }])
    const hexes = reachableHexes(state, 'A1')
    // speed 2 on an open board: 6 + 12 hexes
    expect(hexes).toHaveLength(18)
    expect(hexes.every(h => distance(h, { col: 5, row: 4 }) <= 2)).toBe(true)
  })

  it('is clipped by the board edge', () => {
    const state = makeState([{ id: 'A1', unitId: 'slug', side: 'attacker', pos: { col: 0, row: 0 } }])
    expect(reachableHexes(state, 'A1').every(h => h.col >= 0 && h.row >= 0)).toBe(true)
    expect(canReach(state, 'A1', { col: -1, row: 0 })).toBe(false)
  })

  it('cannot end on or pass through other stacks', () => {
    // Slug in a corner, walled in by two stacks: (1,0) and (0,1) are its only neighbours.
    const state = makeState([
      { id: 'A1', unitId: 'slug', side: 'attacker', pos: { col: 0, row: 0 } },
      { id: 'A2', unitId: 'footman', side: 'attacker', pos: { col: 1, row: 0 } },
      { id: 'D1', unitId: 'footman', side: 'defender', pos: { col: 0, row: 1 } },
    ])
    expect(reachableHexes(state, 'A1')).toEqual([])
  })

  it('counts path length around obstacles, not straight-line distance', () => {
    // A wall in column 3 rows 0-7 forces a detour through row 8.
    const wall = Array.from({ length: 8 }, (_, row) => ({
      id: `W${row}`,
      unitId: 'footman',
      side: 'defender' as const,
      pos: { col: 3, row },
    }))
    const state = makeState([{ id: 'A1', unitId: 'bat', side: 'attacker', pos: { col: 2, row: 0 } }, ...wall])
    state.units = { ...state.units, walker: { ...state.units.bat!, id: 'walker', abilities: [], speed: 6 } }
    state.stacks[0]!.unitId = 'walker'
    expect(canReach(state, 'A1', { col: 4, row: 0 })).toBe(false)
    // straight-line it is 2 away, but a walker would need far more than 6 steps
    expect(reachableMap(state, 'A1').has(hexKey({ col: 4, row: 0 }))).toBe(false)
  })

  it('lets flyers hop over stacks', () => {
    const wall = Array.from({ length: 9 }, (_, row) => ({
      id: `W${row}`,
      unitId: 'footman',
      side: 'defender' as const,
      pos: { col: 3, row },
    }))
    const state = makeState([{ id: 'A1', unitId: 'bat', side: 'attacker', pos: { col: 2, row: 4 } }, ...wall])
    expect(canReach(state, 'A1', { col: 4, row: 4 })).toBe(true)
    expect(canReach(state, 'A1', { col: 3, row: 4 })).toBe(false)
  })
})
