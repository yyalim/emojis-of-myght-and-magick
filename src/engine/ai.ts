import { stackOptions } from './battle'
import { distance, hexKey } from './hex'
import { reachableMap } from './movement'
import { activeStack, enemiesOf, findStack, totalHp } from './state'
import type { Action, BattleState, Stack } from './types'

/**
 * Simple AI for the active stack:
 * 1. Shoot or attack the reachable enemy with the least total HP left.
 * 2. Otherwise move as close as possible to the nearest enemy.
 * 3. If it cannot get any closer, defend.
 */
export function chooseAiAction(state: BattleState): Action | null {
  const stack = activeStack(state)
  if (!stack || state.winner) return null
  const options = stackOptions(state, stack.id)

  const weakest = (ids: string[]): Stack | undefined =>
    ids
      .map(id => findStack(state, id)!)
      .sort((a, b) => totalHp(state, a) - totalHp(state, b) || a.id.localeCompare(b.id))[0]

  const shootTarget = weakest(options.shoot)
  if (shootTarget) return { type: 'shoot', stackId: stack.id, targetId: shootTarget.id }

  const meleeTarget = weakest(options.melee.map(m => m.targetId))
  if (meleeTarget) {
    const from = options.melee.find(m => m.targetId === meleeTarget.id)!.from[0]!
    return { type: 'attack', stackId: stack.id, targetId: meleeTarget.id, from }
  }

  const enemies = enemiesOf(state, stack)
  if (enemies.length === 0) return { type: 'defend', stackId: stack.id }

  const nearest = (hex: Stack['pos']) => Math.min(...enemies.map(e => distance(hex, e.pos)))
  const reach = reachableMap(state, stack.id)
  let best = { hex: stack.pos, score: nearest(stack.pos), steps: 0 }
  for (const { hex, steps } of reach.values()) {
    const score = nearest(hex)
    if (score < best.score || (score === best.score && steps < best.steps)) best = { hex, score, steps }
  }
  if (hexKey(best.hex) === hexKey(stack.pos)) return { type: 'defend', stackId: stack.id }
  return { type: 'move', stackId: stack.id, to: best.hex }
}
