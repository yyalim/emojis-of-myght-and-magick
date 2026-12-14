import { distance, hexKey, inBounds, neighbors, allHexes } from './hex'
import { findStack, hasAbility, unitOf } from './state'
import type { BattleState, Hex } from './types'

/**
 * Every hex a stack can end its move on, with the number of steps to get there.
 * Walkers path around other stacks (breadth-first search, 1 step per hex);
 * flyers ignore them and only need a free destination within range.
 * The stack's own hex is included with distance 0.
 */
export function reachableMap(state: BattleState, stackId: string): Map<string, { hex: Hex; steps: number }> {
  const stack = findStack(state, stackId)
  const out = new Map<string, { hex: Hex; steps: number }>()
  if (!stack) return out

  const unit = unitOf(state, stack)
  const occupied = new Set(state.stacks.filter(s => s.id !== stackId).map(s => hexKey(s.pos)))
  out.set(hexKey(stack.pos), { hex: stack.pos, steps: 0 })

  if (hasAbility(unit, 'flying')) {
    for (const hex of allHexes(state.config)) {
      const d = distance(stack.pos, hex)
      if (d > 0 && d <= unit.speed && !occupied.has(hexKey(hex))) out.set(hexKey(hex), { hex, steps: d })
    }
    return out
  }

  let frontier: Hex[] = [stack.pos]
  for (let steps = 1; steps <= unit.speed && frontier.length > 0; steps++) {
    const next: Hex[] = []
    for (const hex of frontier) {
      for (const n of neighbors(hex, state.config)) {
        const key = hexKey(n)
        if (out.has(key) || occupied.has(key)) continue
        out.set(key, { hex: n, steps })
        next.push(n)
      }
    }
    frontier = next
  }
  return out
}

/** Hexes the stack can move to this turn (its own hex excluded). */
export function reachableHexes(state: BattleState, stackId: string): Hex[] {
  return [...reachableMap(state, stackId).values()].filter(r => r.steps > 0).map(r => r.hex)
}

export function canReach(state: BattleState, stackId: string, to: Hex): boolean {
  return inBounds(to, state.config) && reachableMap(state, stackId).has(hexKey(to))
}
