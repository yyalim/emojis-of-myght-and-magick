import { describe, expect, it } from 'vitest'
import { endTurn, initiativeOrder, startRound, waitTurn } from '../turnOrder'
import { makeState } from './fixtures'

const specs = () =>
  makeState([
    { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 0 }, slot: 0 }, // speed 4
    { id: 'A2', unitId: 'slug', side: 'attacker', pos: { col: 0, row: 2 }, slot: 1 }, // speed 2
    { id: 'D1', unitId: 'bat', side: 'defender', pos: { col: 10, row: 0 }, slot: 0 }, // speed 6
    { id: 'D2', unitId: 'archer', side: 'defender', pos: { col: 10, row: 2 }, slot: 1 }, // speed 4
  ])

describe('turn order', () => {
  it('sorts by speed, attacker first on ties', () => {
    expect(initiativeOrder(specs())).toEqual(['D1', 'A1', 'D2', 'A2'])
  })

  it('breaks same-side ties by army slot', () => {
    const state = makeState([
      { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 0 }, slot: 1 },
      { id: 'A2', unitId: 'footman', side: 'attacker', pos: { col: 0, row: 2 }, slot: 0 },
    ])
    expect(initiativeOrder(state)).toEqual(['A2', 'A1'])
  })

  it('starts a new round when everyone has acted, resetting retaliation and wait', () => {
    const state = specs()
    state.round = 0
    startRound(state)
    expect(state.round).toBe(1)
    state.stacks.forEach(s => (s.retaliatedThisRound = true))
    for (let i = 0; i < 4; i++) endTurn(state)
    expect(state.round).toBe(2)
    expect(state.queue).toEqual(['D1', 'A1', 'D2', 'A2'])
    expect(state.stacks.every(s => !s.retaliatedThisRound)).toBe(true)
    expect(state.log.filter(e => e.kind === 'round')).toHaveLength(2)
  })

  it('wait moves the active stack to the end of the round', () => {
    const state = specs()
    state.queue = initiativeOrder(state)
    waitTurn(state)
    expect(state.queue).toEqual(['A1', 'D2', 'A2', 'D1'])
  })

  it('skips stacks that died before their turn', () => {
    const state = specs()
    state.queue = initiativeOrder(state)
    state.stacks = state.stacks.filter(s => s.id !== 'A1')
    endTurn(state)
    expect(state.queue).toEqual(['D2', 'A2'])
  })

  it('clears defending when the stack gets its next turn', () => {
    const state = specs()
    state.queue = ['D1', 'A1']
    state.stacks.find(s => s.id === 'A1')!.defending = true
    endTurn(state)
    expect(state.stacks.find(s => s.id === 'A1')!.defending).toBe(false)
  })
})
