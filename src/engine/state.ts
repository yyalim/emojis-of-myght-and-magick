import type { BattleState, Side, Stack, UnitDef } from './types'

export function unitOf(state: BattleState, stack: Stack): UnitDef {
  const unit = state.units[stack.unitId]
  if (!unit) throw new Error(`Unknown unit "${stack.unitId}"`)
  return unit
}

export function findStack(state: BattleState, id: string): Stack | undefined {
  return state.stacks.find(s => s.id === id)
}

export function stackAt(state: BattleState, col: number, row: number): Stack | undefined {
  return state.stacks.find(s => s.pos.col === col && s.pos.row === row)
}

export function enemiesOf(state: BattleState, stack: Stack): Stack[] {
  return state.stacks.filter(s => s.side !== stack.side)
}

export function opposite(side: Side): Side {
  return side === 'attacker' ? 'defender' : 'attacker'
}

export function hasAbility(unit: UnitDef, ability: NonNullable<UnitDef['abilities']>[number]): boolean {
  return unit.abilities?.includes(ability) ?? false
}

/** Total hit points left in a stack. */
export function totalHp(state: BattleState, stack: Stack): number {
  return (stack.count - 1) * unitOf(state, stack).hp + stack.topHp
}

export function activeStack(state: BattleState): Stack | undefined {
  const id = state.queue[0]
  return id === undefined ? undefined : findStack(state, id)
}

/**
 * Deep-copies a battle. Written by hand (instead of structuredClone) so it also
 * works on proxied objects, such as state held in a UI store.
 */
export function cloneState(state: BattleState): BattleState {
  return {
    config: { ...state.config },
    units: state.units,
    stacks: state.stacks.map(s => ({ ...s, pos: { ...s.pos } })),
    round: state.round,
    queue: [...state.queue],
    winner: state.winner,
    log: [...state.log],
    rngState: state.rngState,
  }
}
