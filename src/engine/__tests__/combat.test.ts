import { describe, expect, it } from 'vitest'
import {
  applyDamage,
  attackDefenseModifier,
  calculateDamage,
  checkWinner,
  resolveMelee,
  resolveShot,
} from '../combat'
import type { Roll } from '../rng'
import { makeState } from './fixtures'

const minRoll: Roll = min => min
const maxRoll: Roll = (_min, max) => max

const duel = () =>
  makeState([
    { id: 'A1', unitId: 'footman', side: 'attacker', pos: { col: 4, row: 4 }, count: 10 },
    { id: 'D1', unitId: 'footman', side: 'defender', pos: { col: 5, row: 4 }, count: 10 },
  ])

describe('attack/defense modifier', () => {
  it('is neutral when attack equals defense', () => {
    expect(attackDefenseModifier(5, 5)).toBe(1)
  })
  it('adds 5% per point of attack advantage, capped at +300%', () => {
    expect(attackDefenseModifier(10, 5)).toBeCloseTo(1.25)
    expect(attackDefenseModifier(200, 0)).toBe(4)
  })
  it('removes 2.5% per point of defense advantage, capped at -70%', () => {
    expect(attackDefenseModifier(5, 9)).toBeCloseTo(0.9)
    expect(attackDefenseModifier(0, 200)).toBeCloseTo(0.3)
  })
})

describe('damage calculation', () => {
  it('scales with stack count and the damage roll', () => {
    const state = duel()
    const [a, d] = state.stacks
    expect(calculateDamage(state, a!, d!, minRoll)).toBe(20) // 10 × 2
    expect(calculateDamage(state, a!, d!, maxRoll)).toBe(40) // 10 × 4
    a!.count = 3
    expect(calculateDamage(state, a!, d!, maxRoll)).toBe(12)
  })

  it('applies the attack/defense modifier and rounds down', () => {
    const state = makeState([
      { id: 'A1', unitId: 'bat', side: 'attacker', pos: { col: 4, row: 4 }, count: 3 }, // atk 8, dmg 5
      { id: 'D1', unitId: 'archer', side: 'defender', pos: { col: 5, row: 4 } }, // def 3
    ])
    // 3 × 5 × (1 + 0.05 × 5) = 18.75 → 18
    expect(calculateDamage(state, state.stacks[0]!, state.stacks[1]!, maxRoll)).toBe(18)
  })

  it('defending raises defense by 20%', () => {
    const state = duel()
    const [a, d] = state.stacks
    d!.defending = true // def 5 → 6: × 0.975
    expect(calculateDamage(state, a!, d!, maxRoll)).toBe(39)
  })

  it('halves damage for ranged units in melee and never goes below 1', () => {
    const state = makeState([
      { id: 'A1', unitId: 'archer', side: 'attacker', pos: { col: 4, row: 4 }, count: 1 },
      { id: 'D1', unitId: 'slug', side: 'defender', pos: { col: 5, row: 4 } },
    ])
    const [a, d] = state.stacks
    expect(calculateDamage(state, a!, d!, maxRoll, { halved: true })).toBe(1)
  })
})

describe('applying damage', () => {
  it('kills whole creatures and wounds the next one', () => {
    const state = duel()
    const d = state.stacks[1]!
    expect(applyDamage(state, d, 25)).toBe(2)
    expect(d.count).toBe(8)
    expect(d.topHp).toBe(5)
  })

  it('hits the wounded front creature first', () => {
    const state = duel()
    const d = state.stacks[1]!
    d.topHp = 3
    expect(applyDamage(state, d, 3)).toBe(1)
    expect(d.count).toBe(9)
    expect(d.topHp).toBe(10)
  })

  it('reduces the stack to zero on overkill', () => {
    const state = duel()
    const d = state.stacks[1]!
    expect(applyDamage(state, d, 1000)).toBe(10)
    expect(d.count).toBe(0)
  })
})

describe('retaliation', () => {
  it('the defender strikes back once per round', () => {
    const state = duel()
    const [a, d] = state.stacks
    resolveMelee(state, a!, d!, minRoll)
    // A1 deals 20: D1 → 8. D1 retaliates with 8 × 2 = 16: A1 → 9 (topHp 4)
    expect(d!.count).toBe(8)
    expect(a!.count).toBe(9)
    expect(a!.topHp).toBe(4)
    expect(d!.retaliatedThisRound).toBe(true)

    resolveMelee(state, a!, d!, minRoll)
    // second attack this round: no retaliation
    expect(a!.count).toBe(9)
    expect(state.log.filter(e => e.kind === 'damage' && e.retaliation)).toHaveLength(1)
  })

  it('retaliates with the survivors only', () => {
    const state = duel()
    const [a, d] = state.stacks
    d!.count = 2
    resolveMelee(state, a!, d!, (_min, _max) => 1)
    // A1 deals 10: D1 → 1 creature, retaliates 1 × 1 = 1
    expect(d!.count).toBe(1)
    expect(a!.topHp).toBe(9)
  })

  it('dead stacks do not retaliate and are removed', () => {
    const state = duel()
    const [a, d] = state.stacks
    d!.count = 1
    resolveMelee(state, a!, d!, minRoll)
    expect(state.stacks.map(s => s.id)).toEqual(['A1'])
    expect(a!.count).toBe(10)
    expect(state.log.at(-1)).toEqual({ kind: 'death', stackId: 'D1' })
  })

  it('noRetaliation attackers are never struck back', () => {
    const state = makeState([
      { id: 'A1', unitId: 'bat', side: 'attacker', pos: { col: 4, row: 4 }, count: 1 },
      { id: 'D1', unitId: 'footman', side: 'defender', pos: { col: 5, row: 4 } },
    ])
    resolveMelee(state, state.stacks[0]!, state.stacks[1]!, minRoll)
    expect(state.stacks[0]!.topHp).toBe(20)
    expect(state.stacks[1]!.retaliatedThisRound).toBe(false)
  })

  it('shooting uses ammo and provokes no retaliation', () => {
    const state = makeState([
      { id: 'A1', unitId: 'archer', side: 'attacker', pos: { col: 0, row: 4 }, count: 5 },
      { id: 'D1', unitId: 'footman', side: 'defender', pos: { col: 10, row: 4 } },
    ])
    const [a, d] = state.stacks
    resolveShot(state, a!, d!, maxRoll)
    expect(a!.shotsLeft).toBe(1)
    expect(a!.count).toBe(5)
    expect(d!.retaliatedThisRound).toBe(false)
    expect(state.log.at(-1)).toMatchObject({ kind: 'damage', ranged: true, retaliation: false })
  })
})

describe('win condition', () => {
  it('no winner while both sides have stacks', () => {
    expect(checkWinner(duel())).toBeNull()
  })

  it('the side with stacks left wins and the queue is cleared', () => {
    const state = duel()
    state.stacks = state.stacks.filter(s => s.side === 'defender')
    expect(checkWinner(state)).toBe('defender')
    expect(state.winner).toBe('defender')
    expect(state.queue).toEqual([])
    expect(state.log.at(-1)).toEqual({ kind: 'end', winner: 'defender' })
  })

  it('a stack killed by retaliation can lose the battle for the attacker', () => {
    const state = duel()
    const [a, d] = state.stacks
    a!.count = 1
    d!.count = 10
    resolveMelee(state, a!, d!, minRoll)
    expect(checkWinner(state)).toBe('defender')
  })
})
