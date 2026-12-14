import type { BattleConfig, Hex } from './types'

/**
 * Hex math for an "odd-r" offset grid (odd rows shifted right), which is how
 * the battlefield is drawn. Distances and neighbours are computed in cube
 * coordinates, where they are simple.
 * See https://www.redblobgames.com/grids/hexagons/
 */

interface Cube {
  x: number
  y: number
  z: number
}

export function toCube({ col, row }: Hex): Cube {
  const x = col - (row - (row & 1)) / 2
  const z = row
  return { x, y: -x - z, z }
}

export function fromCube({ x, z }: Cube): Hex {
  return { col: x + (z - (z & 1)) / 2, row: z }
}

const CUBE_DIRECTIONS: readonly Cube[] = [
  { x: 1, y: -1, z: 0 },
  { x: 1, y: 0, z: -1 },
  { x: 0, y: 1, z: -1 },
  { x: -1, y: 1, z: 0 },
  { x: -1, y: 0, z: 1 },
  { x: 0, y: -1, z: 1 },
]

export function hexKey({ col, row }: Hex): string {
  return `${col},${row}`
}

export function sameHex(a: Hex, b: Hex): boolean {
  return a.col === b.col && a.row === b.row
}

export function inBounds({ col, row }: Hex, config: BattleConfig): boolean {
  return col >= 0 && row >= 0 && col < config.cols && row < config.rows
}

export function distance(a: Hex, b: Hex): number {
  const ca = toCube(a)
  const cb = toCube(b)
  return Math.max(Math.abs(ca.x - cb.x), Math.abs(ca.y - cb.y), Math.abs(ca.z - cb.z))
}

export function isAdjacent(a: Hex, b: Hex): boolean {
  return distance(a, b) === 1
}

/** The (up to six) on-board neighbours of a hex. */
export function neighbors(hex: Hex, config: BattleConfig): Hex[] {
  const c = toCube(hex)
  return CUBE_DIRECTIONS.map(d => fromCube({ x: c.x + d.x, y: c.y + d.y, z: c.z + d.z })).filter(h =>
    inBounds(h, config),
  )
}

export function allHexes(config: BattleConfig): Hex[] {
  const out: Hex[] = []
  for (let row = 0; row < config.rows; row++) {
    for (let col = 0; col < config.cols; col++) out.push({ col, row })
  }
  return out
}
