import { checkWinner, resolveMelee, resolveShot } from './combat'
import { hexKey, isAdjacent, neighbors, sameHex } from './hex'
import { reachableMap } from './movement'
import { Rng } from './rng'
import { activeStack, cloneState, enemiesOf, findStack, unitOf } from './state'
import { endTurn, startRound, waitTurn } from './turnOrder'
import type {
  Action,
  ActionResult,
  Armies,
  ArmySlot,
  BattleConfig,
  BattleState,
  Hex,
  MeleeTarget,
  Side,
  Stack,
  StackOptions,
  UnitDef,
} from './types'

export const DEFAULT_CONFIG: BattleConfig = { cols: 11, rows: 9 }

/** Spreads n stacks evenly down a column: 3 → rows 1,4,7; 5 → rows 0,2,4,6,8. */
export function deploymentRows(n: number, rows: number): number[] {
  return Array.from({ length: n }, (_, i) => Math.round(((i + 0.5) * rows) / n - 0.5))
}

export function createBattle(
  units: Record<string, UnitDef>,
  armies: Armies,
  seed: number,
  config: BattleConfig = DEFAULT_CONFIG,
): BattleState {
  const deploy = (side: Side, army: readonly ArmySlot[]): Stack[] => {
    const rows = deploymentRows(army.length, config.rows)
    const col = side === 'attacker' ? 0 : config.cols - 1
    return army.map((slot, i) => {
      const unit = units[slot.unitId]
      if (!unit) throw new Error(`Unknown unit "${slot.unitId}"`)
      return {
        id: `${side === 'attacker' ? 'A' : 'D'}${i + 1}`,
        unitId: unit.id,
        side,
        slot: i,
        count: slot.count,
        topHp: unit.hp,
        pos: { col, row: rows[i]! },
        shotsLeft: unit.shots ?? 0,
        retaliatedThisRound: false,
        defending: false,
        waited: false,
      }
    })
  }

  const state: BattleState = {
    config,
    units,
    stacks: [...deploy('attacker', armies.attacker), ...deploy('defender', armies.defender)],
    round: 0,
    queue: [],
    winner: null,
    log: [],
    rngState: seed,
  }
  startRound(state)
  checkWinner(state)
  return state
}

export function activeStackId(state: BattleState): string | null {
  return state.winner ? null : (state.queue[0] ?? null)
}

/** A ranged unit can shoot if it has ammo and no enemy is standing next to it. */
export function canShoot(state: BattleState, stack: Stack): boolean {
  if (!unitOf(state, stack).ranged || stack.shotsLeft <= 0) return false
  return !enemiesOf(state, stack).some(e => isAdjacent(e.pos, stack.pos))
}

/** Everything the given stack may do right now (it does not have to be its turn). */
export function stackOptions(state: BattleState, stackId: string): StackOptions {
  const stack = findStack(state, stackId)
  if (!stack) return { stackId, reachable: [], melee: [], shoot: [], canWait: false }

  const reach = reachableMap(state, stackId)
  const reachable = [...reach.values()].filter(r => r.steps > 0).map(r => r.hex)

  const melee: MeleeTarget[] = []
  for (const enemy of enemiesOf(state, stack)) {
    const from = neighbors(enemy.pos, state.config)
      .filter(h => reach.has(hexKey(h)))
      .sort((a, b) => reach.get(hexKey(a))!.steps - reach.get(hexKey(b))!.steps)
    if (from.length > 0) melee.push({ targetId: enemy.id, from })
  }

  const shoot = canShoot(state, stack) ? enemiesOf(state, stack).map(e => e.id) : []
  return { stackId, reachable, melee, shoot, canWait: !stack.waited }
}

/**
 * Applies one action for the active stack and returns the new state.
 * The input state is never mutated.
 */
export function applyAction(input: BattleState, action: Action): ActionResult {
  if (input.winner) return { ok: false, error: 'The battle is over' }
  const state = cloneState(input)
  const stack = activeStack(state)
  if (!stack || stack.id !== action.stackId) return { ok: false, error: `It is not ${action.stackId}'s turn` }

  const rng = new Rng(state.rngState)
  const roll = (min: number, max: number) => rng.int(min, max)

  switch (action.type) {
    case 'move': {
      if (sameHex(action.to, stack.pos) || !reachableMap(state, stack.id).has(hexKey(action.to))) {
        return { ok: false, error: 'That hex is out of reach' }
      }
      moveTo(state, stack, action.to)
      break
    }

    case 'attack': {
      const target = findStack(state, action.targetId)
      if (!target || target.side === stack.side) return { ok: false, error: 'Not an enemy stack' }
      const options = stackOptions(state, stack.id).melee.find(m => m.targetId === target.id)
      if (!options) return { ok: false, error: 'That enemy cannot be reached' }
      const from = action.from ?? options.from[0]!
      if (!options.from.some(h => sameHex(h, from))) return { ok: false, error: 'Cannot attack from that hex' }
      if (!sameHex(from, stack.pos)) moveTo(state, stack, from)
      resolveMelee(state, stack, target, roll)
      break
    }

    case 'shoot': {
      const target = findStack(state, action.targetId)
      if (!target || target.side === stack.side) return { ok: false, error: 'Not an enemy stack' }
      if (!canShoot(state, stack)) return { ok: false, error: 'This stack cannot shoot now' }
      resolveShot(state, stack, target, roll)
      break
    }

    case 'wait': {
      if (stack.waited) return { ok: false, error: 'Already waited this round' }
      stack.waited = true
      state.log.push({ kind: 'wait', stackId: stack.id })
      waitTurn(state)
      return { ok: true, state }
    }

    case 'defend': {
      stack.defending = true
      state.log.push({ kind: 'defend', stackId: stack.id })
      break
    }
  }

  state.rngState = rng.state
  if (!checkWinner(state)) {
    // endTurn clears `defending` on the next stack; the defender keeps its bonus until its own next turn.
    endTurn(state)
  }
  return { ok: true, state }
}

function moveTo(state: BattleState, stack: Stack, to: Hex): void {
  stack.pos = { ...to }
  state.log.push({ kind: 'move', stackId: stack.id, to: { ...to } })
}
