/**
 * Small seedable PRNG (mulberry32). The engine stores only the numeric state
 * in BattleState, so battles are pure functions of their seed and actions.
 */
export class Rng {
  constructor(public state: number) {
    this.state = state >>> 0
  }

  /** Float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let t = this.state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }

  /** Integer in [min, max], inclusive. */
  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1))
  }
}

/** A roll function the damage code can take, so tests can force min/max rolls. */
export type Roll = (min: number, max: number) => number
