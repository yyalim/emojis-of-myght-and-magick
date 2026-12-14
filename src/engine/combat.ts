import type { Roll } from './rng'
import { hasAbility, totalHp, unitOf } from './state'
import type { BattleState, Side, Stack } from './types'

export const DEFEND_BONUS = 0.2
const ATTACK_STEP = 0.05
const ATTACK_CAP = 3 // +300%
const DEFENSE_STEP = 0.025
const DEFENSE_CAP = 0.7 // -70%

/** Effective defense, including the +20% from the Defend action. */
export function effectiveDefense(state: BattleState, stack: Stack): number {
  const base = unitOf(state, stack).defense
  return stack.defending ? base + Math.max(1, Math.round(base * DEFEND_BONUS)) : base
}

/**
 * HoMM-style attack/defense multiplier: +5% per point of attack over defense
 * (max +300%), -2.5% per point of defense over attack (max -70%).
 */
export function attackDefenseModifier(attack: number, defense: number): number {
  if (attack > defense) return 1 + Math.min(ATTACK_CAP, ATTACK_STEP * (attack - defense))
  if (defense > attack) return 1 - Math.min(DEFENSE_CAP, DEFENSE_STEP * (defense - attack))
  return 1
}

export interface DamageOptions {
  /** Ranged units fighting in melee deal half damage. */
  halved?: boolean
}

/** count × roll(min..max) × modifier, at least 1. */
export function calculateDamage(
  state: BattleState,
  attacker: Stack,
  defender: Stack,
  roll: Roll,
  options: DamageOptions = {},
): number {
  const unit = unitOf(state, attacker)
  const base = attacker.count * roll(unit.damage.min, unit.damage.max)
  const modifier = attackDefenseModifier(unit.attack, effectiveDefense(state, defender))
  const halved = options.halved ? 0.5 : 1
  return Math.max(1, Math.floor(base * modifier * halved))
}

/**
 * Removes `damage` HP from a stack in place: the wounded front creature first,
 * then whole creatures. Returns how many creatures died.
 */
export function applyDamage(state: BattleState, stack: Stack, damage: number): number {
  const hp = unitOf(state, stack).hp
  const before = stack.count
  const remaining = totalHp(state, stack) - damage
  if (remaining <= 0) {
    stack.count = 0
    stack.topHp = 0
  } else {
    stack.count = Math.ceil(remaining / hp)
    stack.topHp = remaining - (stack.count - 1) * hp
  }
  return before - stack.count
}

export function canRetaliate(state: BattleState, attacker: Stack, defender: Stack): boolean {
  return (
    defender.count > 0 && !defender.retaliatedThisRound && !hasAbility(unitOf(state, attacker), 'noRetaliation')
  )
}

/** One strike, logged, with dead stacks removed. */
function strike(state: BattleState, attacker: Stack, target: Stack, roll: Roll, ranged: boolean, retaliation: boolean) {
  const halved = !ranged && unitOf(state, attacker).ranged
  const damage = calculateDamage(state, attacker, target, roll, { halved })
  const killed = applyDamage(state, target, damage)
  state.log.push({ kind: 'damage', attackerId: attacker.id, targetId: target.id, damage, killed, retaliation, ranged })
  if (target.count === 0) {
    state.stacks = state.stacks.filter(s => s.id !== target.id)
    state.log.push({ kind: 'death', stackId: target.id })
  }
}

/** Melee attack plus (at most once per round) the defender's retaliation. Mutates state. */
export function resolveMelee(state: BattleState, attacker: Stack, target: Stack, roll: Roll): void {
  strike(state, attacker, target, roll, false, false)
  if (canRetaliate(state, attacker, target)) {
    target.retaliatedThisRound = true
    strike(state, target, attacker, roll, false, true)
  }
}

/** Ranged attack: uses a shot, never provokes retaliation. Mutates state. */
export function resolveShot(state: BattleState, attacker: Stack, target: Stack, roll: Roll): void {
  attacker.shotsLeft -= 1
  strike(state, attacker, target, roll, true, false)
}

/** Sets and logs the winner if one side has no stacks left. */
export function checkWinner(state: BattleState): Side | null {
  if (state.winner) return state.winner
  const attackers = state.stacks.some(s => s.side === 'attacker')
  const defenders = state.stacks.some(s => s.side === 'defender')
  if (attackers && defenders) return null
  state.winner = attackers ? 'attacker' : 'defender'
  state.queue = []
  state.log.push({ kind: 'end', winner: state.winner })
  return state.winner
}
