import { describe, expect, it } from 'vitest'
import { distance, fromCube, isAdjacent, neighbors, toCube } from '../hex'
import { Rng } from '../rng'

const config = { cols: 11, rows: 9 }

describe('hex math (odd-r)', () => {
  it('round-trips offset <-> cube', () => {
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 11; col++) {
        expect(fromCube(toCube({ col, row }))).toEqual({ col, row })
      }
    }
  })

  it('has six neighbours in the middle of the board, on even and odd rows', () => {
    expect(neighbors({ col: 5, row: 4 }, config)).toHaveLength(6)
    expect(neighbors({ col: 5, row: 3 }, config)).toHaveLength(6)
  })

  it('uses the shifted neighbours for odd rows', () => {
    const odd = neighbors({ col: 5, row: 3 }, config)
    expect(odd).toContainEqual({ col: 6, row: 2 })
    expect(odd).toContainEqual({ col: 5, row: 2 })
    expect(odd).not.toContainEqual({ col: 4, row: 2 })
    const even = neighbors({ col: 5, row: 4 }, config)
    expect(even).toContainEqual({ col: 4, row: 3 })
    expect(even).toContainEqual({ col: 5, row: 3 })
    expect(even).not.toContainEqual({ col: 6, row: 3 })
  })

  it('clips neighbours at the board edge', () => {
    expect(neighbors({ col: 0, row: 0 }, config)).toHaveLength(2)
    expect(neighbors({ col: 10, row: 8 }, config).every(h => h.col <= 10 && h.row <= 8)).toBe(true)
  })

  it('measures distance in hex steps', () => {
    expect(distance({ col: 0, row: 0 }, { col: 10, row: 0 })).toBe(10)
    expect(distance({ col: 0, row: 0 }, { col: 0, row: 8 })).toBe(8)
    expect(distance({ col: 0, row: 0 }, { col: 4, row: 8 })).toBe(8)
    expect(isAdjacent({ col: 5, row: 3 }, { col: 6, row: 4 })).toBe(true)
    expect(isAdjacent({ col: 5, row: 4 }, { col: 6, row: 5 })).toBe(false)
  })
})

describe('Rng', () => {
  it('is deterministic for a seed and stays in range', () => {
    const a = new Rng(42)
    const b = new Rng(42)
    for (let i = 0; i < 100; i++) {
      const v = a.int(1, 6)
      expect(v).toBe(b.int(1, 6))
      expect(v).toBeGreaterThanOrEqual(1)
      expect(v).toBeLessThanOrEqual(6)
    }
  })
})
