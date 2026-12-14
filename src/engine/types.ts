/**
 * Core engine types. The engine is plain TypeScript: no UI framework imports,
 * no DOM, no global state. Everything here is data.
 */

export type Side = 'attacker' | 'defender'

/** Offset coordinates (odd-r layout: odd rows are shifted half a hex to the right). */
export interface Hex {
  col: number
  row: number
}

export interface DamageRange {
  min: number
  max: number
}

/** Extra behaviour switched on by data, not by special-casing unit ids. */
export type Ability =
  | 'flying' // ignores other stacks while moving
  | 'noRetaliation' // enemies cannot retaliate against this unit's melee attacks
  | 'undead'

export interface UnitDef {
  id: string
  name: string
  emoji: string
  faction: string
  /** Hit points per creature. */
  hp: number
  attack: number
  defense: number
  damage: DamageRange
  /** Hexes per turn; also the initiative value. */
  speed: number
  ranged: boolean
  /** Ammunition for ranged units. */
  shots?: number
  abilities?: readonly Ability[]
}

export interface Stack {
  id: string
  unitId: string
  side: Side
  /** Position in the army, used to break initiative ties. */
  slot: number
  /** Creatures alive in the stack. */
  count: number
  /** HP left on the front (possibly wounded) creature. */
  topHp: number
  pos: Hex
  shotsLeft: number
  retaliatedThisRound: boolean
  defending: boolean
  waited: boolean
}

export interface BattleConfig {
  cols: number
  rows: number
}

export interface ArmySlot {
  unitId: string
  count: number
}

export interface Armies {
  attacker: readonly ArmySlot[]
  defender: readonly ArmySlot[]
}

export type Action =
  /** Move to a reachable hex. Ends the turn. */
  | { type: 'move'; stackId: string; to: Hex }
  /** Melee attack, optionally moving to `from` first (must be adjacent to the target). */
  | { type: 'attack'; stackId: string; targetId: string; from?: Hex }
  /** Ranged attack; not allowed while an enemy is adjacent. */
  | { type: 'shoot'; stackId: string; targetId: string }
  /** Act again later this round (once per round). */
  | { type: 'wait'; stackId: string }
  /** Skip the turn and gain +20% defense until the stack's next turn. */
  | { type: 'defend'; stackId: string }

export type LogEntry =
  | { kind: 'round'; round: number }
  | { kind: 'move'; stackId: string; to: Hex }
  | {
      kind: 'damage'
      attackerId: string
      targetId: string
      damage: number
      killed: number
      retaliation: boolean
      ranged: boolean
    }
  | { kind: 'death'; stackId: string }
  | { kind: 'wait'; stackId: string }
  | { kind: 'defend'; stackId: string }
  | { kind: 'end'; winner: Side }

export interface BattleState {
  config: BattleConfig
  /** Unit definitions referenced by stacks. The engine never imports src/data. */
  units: Record<string, UnitDef>
  /** Living stacks. Stacks are removed when their count reaches 0. */
  stacks: Stack[]
  round: number
  /** Ids of stacks still to act this round, in order. queue[0] is the active stack. */
  queue: string[]
  winner: Side | null
  log: LogEntry[]
  /** RNG state travels with the battle so every battle is reproducible from its seed. */
  rngState: number
}

export type ActionResult = { ok: true; state: BattleState } | { ok: false; error: string }

/** A melee target together with the hexes the attacker could strike it from. */
export interface MeleeTarget {
  targetId: string
  from: Hex[]
}

export interface StackOptions {
  stackId: string
  /** Hexes the stack can move to (excluding its own hex). */
  reachable: Hex[]
  melee: MeleeTarget[]
  /** Enemy ids that can be shot this turn. */
  shoot: string[]
  canWait: boolean
}
