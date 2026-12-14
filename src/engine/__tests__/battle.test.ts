import { describe, expect, it } from 'vitest'
import { chooseAiAction } from '../ai'
import { applyAction, createBattle, deploymentRows, stackOptions } from '../battle'
import type { Action, BattleState } from '../types'
import { makeState, testUnits } from './fixtures'

function ok(result: ReturnType<typeof applyAction>): BattleState {
  if (!result.ok) throw new Error(result.error)
  return result.state
}

describe('createBattle', () => {
  it('deploys armies on opposite edges, spread evenly', () => {
    expect(deploymentRows(3, 9)).toEqual([1, 4, 7])
    expect(deploymentRows(5, 9)).toEqual([0, 2, 4, 6, 8])
    const state = createBattle(
      testUnits,
      {
        attacker: [
          { unitId: 'footman', count: 20 },
          { unitId: 'archer', count: 10 },
          { unitId: 'slug', count: 5 },
        ],
        defender: [{ unitId: 'bat', count: 4 }],
      },
      7,
    )
    expect(state.stacks.filter(s => s.side === 'attacker').map(s => s.pos)).toEqual([
      { col: 0, row: 1 },
      { col: 0, row: 4 },
      { col: 0, row: 7 },
    ])
    expect(state.stacks.find(s => s.id === 'D1')!.pos).toEqual({ col: 10, row: 4 })
    expect(state.round).toBe(1)
    expect(state.queue[0]).toBe('D1') // bat is fastest
    expect(state.stacks.find(s => s.id === 'A2')!.shotsLeft).toBe(2)
  })
})

describe('applyAction', () => {
  const setup = () =>
    makeState([
      { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 2, row: 4 } },
      { id: 'A2', unitId: 'archer', side: 'attacker', pos: { col: 0, row: 4 } },
      { id: 'D1', unitId: 'footman', side: 'defender', pos: { col: 6, row: 4 } },
    ])

  it('does not mutate the input state', () => {
    const state = setup()
    const before = JSON.stringify(state)
    ok(applyAction(state, { type: 'move', stackId: 'A1', to: { col: 3, row: 4 } }))
    expect(JSON.stringify(state)).toBe(before)
  })

  it('rejects actions out of turn or out of reach', () => {
    const state = setup()
    expect(applyAction(state, { type: 'move', stackId: 'A2', to: { col: 1, row: 4 } }).ok).toBe(false)
    expect(applyAction(state, { type: 'move', stackId: 'A1', to: { col: 9, row: 4 } }).ok).toBe(false)
  })

  it('moves and passes the turn', () => {
    const next = ok(applyAction(setup(), { type: 'move', stackId: 'A1', to: { col: 5, row: 4 } }))
    expect(next.stacks.find(s => s.id === 'A1')!.pos).toEqual({ col: 5, row: 4 })
    expect(next.queue[0]).toBe('A2')
  })

  it('melee units must end adjacent: move-and-attack in one action', () => {
    const state = setup()
    const options = stackOptions(state, 'A1')
    expect(options.melee.map(m => m.targetId)).toEqual(['D1'])
    const next = ok(applyAction(state, { type: 'attack', stackId: 'A1', targetId: 'D1' }))
    const a1 = next.stacks.find(s => s.id === 'A1')!
    expect(a1.pos).toEqual({ col: 5, row: 4 }) // closest hex next to D1
    expect(next.log.some(e => e.kind === 'damage' && e.retaliation)).toBe(true)
  })

  it('melee attacks on enemies out of reach are rejected', () => {
    const state = setup()
    state.stacks.find(s => s.id === 'D1')!.pos = { col: 10, row: 4 }
    expect(applyAction(state, { type: 'attack', stackId: 'A1', targetId: 'D1' }).ok).toBe(false)
  })

  it('ranged units shoot from anywhere unless an enemy is adjacent', () => {
    const state = setup()
    state.queue = ['A2', 'A1', 'D1']
    expect(stackOptions(state, 'A2').shoot).toEqual(['D1'])
    const next = ok(applyAction(state, { type: 'shoot', stackId: 'A2', targetId: 'D1' }))
    expect(next.stacks.find(s => s.id === 'A2')!.shotsLeft).toBe(1)

    state.stacks.find(s => s.id === 'D1')!.pos = { col: 1, row: 4 }
    expect(stackOptions(state, 'A2').shoot).toEqual([])
    expect(applyAction(state, { type: 'shoot', stackId: 'A2', targetId: 'D1' }).ok).toBe(false)
  })

  it('wait is allowed once per round', () => {
    const state = setup()
    const next = ok(applyAction(state, { type: 'wait', stackId: 'A1' }))
    expect(next.queue).toEqual(['A2', 'D1', 'A1'])
    const later = ok(applyAction(ok(applyAction(next, { type: 'defend', stackId: 'A2' })), { type: 'defend', stackId: 'D1' }))
    expect(later.queue[0]).toBe('A1')
    expect(applyAction(later, { type: 'wait', stackId: 'A1' }).ok).toBe(false)
  })

  it('defend lasts until the stack acts again', () => {
    let state = ok(applyAction(setup(), { type: 'defend', stackId: 'A1' }))
    expect(state.stacks.find(s => s.id === 'A1')!.defending).toBe(true)
    state = ok(applyAction(state, { type: 'defend', stackId: 'A2' }))
    state = ok(applyAction(state, { type: 'defend', stackId: 'D1' }))
    // new round, A1 is active again: bonus gone
    expect(state.round).toBe(2)
    expect(state.stacks.find(s => s.id === 'A1')!.defending).toBe(false)
  })

  it('ends the battle when one side is wiped out', () => {
    const state = setup()
    state.stacks.find(s => s.id === 'D1')!.count = 1
    state.stacks.find(s => s.id === 'D1')!.pos = { col: 3, row: 4 }
    const next = ok(applyAction(state, { type: 'attack', stackId: 'A1', targetId: 'D1', from: { col: 2, row: 4 } }))
    expect(next.winner).toBe('attacker')
    expect(next.queue).toEqual([])
    expect(applyAction(next, { type: 'defend', stackId: 'A2' }).ok).toBe(false)
  })

  it('is deterministic for the same seed and actions', () => {
    const action: Action = { type: 'attack', stackId: 'A1', targetId: 'D1' }
    expect(ok(applyAction(setup(), action))).toEqual(ok(applyAction(setup(), action)))
  })
})

describe('AI', () => {
  it('shoots the weakest target when it can', () => {
    const state = makeState([
      { id: 'D1', unitId: 'archer', side: 'defender', pos: { col: 10, row: 4 } },
      { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 0 }, count: 10 },
      { id: 'A2', unitId: 'slug', side: 'attacker', pos: { col: 0, row: 8 }, count: 2 },
      { id: 'A3', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 4 }, count: 3 },
    ])
    // totals: A1 100, A2 60, A3 30
    expect(chooseAiAction(state)).toEqual({ type: 'shoot', stackId: 'D1', targetId: 'A3' })
  })

  it('melees the weakest reachable target', () => {
    const state = makeState([
      { id: 'D1', unitId: 'footman', side: 'defender', pos: { col: 5, row: 4 } },
      { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 3, row: 4 }, count: 1 },
      { id: 'A2', unitId: 'footman', side: 'attacker', pos: { col: 7, row: 4 }, count: 5 },
      { id: 'A3', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 0 }, count: 1 },
    ])
    state.stacks.find(s => s.id === 'A3')!.topHp = 1 // weakest, but out of reach
    const action = chooseAiAction(state)
    expect(action).toMatchObject({ type: 'attack', stackId: 'D1', targetId: 'A1' })
  })

  it('moves toward the nearest enemy when nothing is in reach', () => {
    const state = makeState([
      { id: 'D1', unitId: 'slug', side: 'defender', pos: { col: 10, row: 4 } },
      { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 4 } },
    ])
    expect(chooseAiAction(state)).toEqual({ type: 'move', stackId: 'D1', to: { col: 8, row: 4 } })
  })

  it('an AI-only battle always finishes', () => {
    let state = createBattle(
      testUnits,
      {
        attacker: [
          { unitId: 'footman', count: 15 },
          { unitId: 'archer', count: 8 },
          { unitId: 'slug', count: 5 },
        ],
        defender: [
          { unitId: 'bat', count: 4 },
          { unitId: 'footman', count: 12 },
          { unitId: 'archer', count: 6 },
        ],
      },
      123,
    )
    for (let i = 0; i < 500 && !state.winner; i++) {
      const action = chooseAiAction(state)!
      state = ok(applyAction(state, action))
    }
    expect(state.winner).not.toBeNull()
  })
})
