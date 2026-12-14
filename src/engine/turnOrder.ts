import { unitOf } from './state'
import type { BattleState, Stack } from './types'

/**
 * Initiative order for a fresh round: fastest first. Ties go to the attacker,
 * then to the lower army slot.
 */
export function initiativeOrder(state: BattleState): string[] {
  return [...state.stacks]
    .sort((a, b) => compareInitiative(state, a, b))
    .map(s => s.id)
}

function compareInitiative(state: BattleState, a: Stack, b: Stack): number {
  const speed = unitOf(state, b).speed - unitOf(state, a).speed
  if (speed !== 0) return speed
  if (a.side !== b.side) return a.side === 'attacker' ? -1 : 1
  return a.slot - b.slot
}

/** Starts the next round in place: refreshes retaliation/wait and rebuilds the queue. */
export function startRound(state: BattleState): void {
  state.round += 1
  for (const s of state.stacks) {
    s.retaliatedThisRound = false
    s.waited = false
  }
  state.queue = initiativeOrder(state)
  state.log.push({ kind: 'round', round: state.round })
}

/**
 * Finishes the active stack's turn in place. Starts a new round when the queue
 * runs out. Defending ends when a stack's next turn begins.
 */
export function endTurn(state: BattleState): void {
  state.queue.shift()
  pruneQueue(state)
  if (state.winner) return
  if (state.queue.length === 0) startRound(state)
  beginTurn(state)
}

/** Moves the active stack to the back of this round's queue. */
export function waitTurn(state: BattleState): void {
  const id = state.queue.shift()
  if (id === undefined) return
  state.queue.push(id)
  beginTurn(state)
}

/** Drops dead stacks from the queue. */
export function pruneQueue(state: BattleState): void {
  const alive = new Set(state.stacks.map(s => s.id))
  state.queue = state.queue.filter(id => alive.has(id))
}

function beginTurn(state: BattleState): void {
  const id = state.queue[0]
  const stack = state.stacks.find(s => s.id === id)
  if (stack) stack.defending = false
}
