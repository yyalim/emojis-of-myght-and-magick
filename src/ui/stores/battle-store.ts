import { Store } from '@geajs/core'
import { FIRST_BATTLE } from '../../data/armies'
import { UNIT_TABLE } from '../../data/units'
import {
  activeStackId,
  allHexes,
  applyAction,
  chooseAiAction,
  createBattle,
  findStack,
  hexKey,
  initiativeOrder,
  stackOptions,
  unitOf,
  type Action,
  type BattleState,
  type Side,
  type Stack,
  type StackOptions,
} from '../../engine'
import { emojiUrl } from '../emoji'
import { formatLog, logActor } from '../log-format'

/** The human plays the attacker; the AI plays the defender. */
export const PLAYER_SIDE: Side = 'attacker'
const AI_DELAY_MS = 650

export type CellHighlight = '' | 'move' | 'melee' | 'shoot'

/** Everything a hex cell needs to render. Plain data, built from the engine state. */
export interface CellView {
  key: string
  col: number
  row: number
  highlight: CellHighlight
  stackId: string
  side: Side | ''
  emoji: string
  url: string
  count: number
  active: boolean
  inspected: boolean
}

export interface QueueItemView {
  key: string
  stackId: string
  side: Side
  emoji: string
  url: string
  count: number
  active: boolean
  nextRound: boolean
}

export interface LogLineView {
  key: string
  text: string
  kind: string
  /** Icon of the acting unit, or '' for round/end lines. */
  url: string
  side: Side | ''
}

export interface StackInfoView {
  name: string
  emoji: string
  url: string
  side: Side
  count: number
  hpText: string
  attack: number
  defense: number
  damage: string
  speed: number
  kind: string
  shots: string
  status: string
}

/**
 * Gea store wrapping the engine. It owns the current BattleState and turns
 * user clicks into engine actions. All rules live in src/engine; this class
 * only orchestrates (player input, AI timing) and derives view data via getters.
 */
class BattleStore extends Store {
  battle: BattleState = createBattle(UNIT_TABLE, FIRST_BATTLE, Date.now())
  /** Stack under the mouse (or last clicked), shown in the info panel. */
  inspectId = ''
  /** unitId and side for every stack ever deployed, so the log can name dead stacks. */
  roster: Record<string, { unitId: string; side: Side }> = rosterOf(this.battle)
  private aiTimer: ReturnType<typeof setTimeout> | undefined

  // ── Derived view data (getters re-run whenever `battle` changes) ──────────

  get activeId(): string {
    return activeStackId(this.battle) ?? ''
  }

  get isPlayerTurn(): boolean {
    const active = findStack(this.battle, this.activeId)
    return !!active && active.side === PLAYER_SIDE
  }

  get options(): StackOptions | null {
    return this.isPlayerTurn ? stackOptions(this.battle, this.activeId) : null
  }

  get cells(): CellView[] {
    const battle = this.battle
    const options = this.options
    const highlights = new Map<string, CellHighlight>()
    if (options) {
      for (const hex of options.reachable) highlights.set(hexKey(hex), 'move')
      for (const m of options.melee) highlights.set(hexKey(findStack(battle, m.targetId)!.pos), 'melee')
      for (const id of options.shoot) highlights.set(hexKey(findStack(battle, id)!.pos), 'shoot')
    }
    const byHex = new Map<string, Stack>(battle.stacks.map(s => [hexKey(s.pos), s]))
    return allHexes(battle.config).map(hex => {
      const key = hexKey(hex)
      const stack = byHex.get(key)
      const emoji = stack ? unitOf(battle, stack).emoji : ''
      return {
        key,
        col: hex.col,
        row: hex.row,
        highlight: highlights.get(key) ?? '',
        stackId: stack?.id ?? '',
        side: stack?.side ?? '',
        emoji,
        url: emoji ? (emojiUrl(emoji) ?? '') : '',
        count: stack?.count ?? 0,
        active: !!stack && stack.id === this.activeId,
        inspected: !!stack && stack.id === this.inspectId,
      }
    })
  }

  /** This round's remaining queue, followed by a preview of next round's order. */
  get queue(): QueueItemView[] {
    const battle = this.battle
    if (battle.winner) return []
    const item = (id: string, nextRound: boolean, index: number): QueueItemView => {
      const stack = findStack(battle, id)!
      const emoji = unitOf(battle, stack).emoji
      return {
        key: `${nextRound ? 'n' : 'c'}${index}-${id}`,
        stackId: id,
        side: stack.side,
        emoji,
        url: emojiUrl(emoji) ?? '',
        count: stack.count,
        active: !nextRound && index === 0,
        nextRound,
      }
    }
    return [
      ...battle.queue.map((id, i) => item(id, false, i)),
      ...initiativeOrder(battle).map((id, i) => item(id, true, i)),
    ]
  }

  get info(): StackInfoView | null {
    const battle = this.battle
    const stack = findStack(battle, this.inspectId) ?? findStack(battle, this.activeId)
    if (!stack) return null
    const unit = unitOf(battle, stack)
    const status = [
      stack.id === this.activeId ? 'Acting now' : '',
      stack.defending ? 'Defending (+20% def)' : '',
      stack.retaliatedThisRound ? 'Already retaliated' : '',
      stack.waited ? 'Waiting' : '',
    ]
      .filter(Boolean)
      .join(' · ')
    return {
      name: unit.name,
      emoji: unit.emoji,
      url: emojiUrl(unit.emoji) ?? '',
      side: stack.side,
      count: stack.count,
      hpText: `${stack.topHp}/${unit.hp}`,
      attack: unit.attack,
      defense: unit.defense,
      damage: `${unit.damage.min}–${unit.damage.max}`,
      speed: unit.speed,
      kind: [unit.ranged ? 'Ranged' : 'Melee', ...(unit.abilities ?? [])].join(', '),
      shots: unit.ranged ? `${stack.shotsLeft}/${unit.shots ?? 0}` : '',
      status,
    }
  }

  /** Newest entries first. */
  get logLines(): LogLineView[] {
    const battle = this.battle
    const lines = battle.log.map((entry, i): LogLineView => {
      const actor = logActor(entry)
      const unit = actor ? battle.units[this.roster[actor]?.unitId ?? ''] : undefined
      return {
        key: `l${i}`,
        text: formatLog(entry, battle, this.roster),
        kind: entry.kind,
        url: unit ? (emojiUrl(unit.emoji) ?? '') : '',
        side: actor ? (this.roster[actor]?.side ?? '') : '',
      }
    })
    return lines.reverse()
  }

  get canWait(): boolean {
    return this.options?.canWait ?? false
  }

  get winner(): Side | '' {
    return this.battle.winner ?? ''
  }

  get round(): number {
    return this.battle.round
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  /** A click on a hex: move, attack or shoot depending on what is there. */
  clickHex(col: number, row: number): void {
    const key = hexKey({ col, row })
    const target = this.battle.stacks.find(s => hexKey(s.pos) === key)
    const options = this.options
    if (target) this.inspectId = target.id
    if (!options) return

    if (target) {
      if (options.shoot.includes(target.id)) {
        this.dispatch({ type: 'shoot', stackId: options.stackId, targetId: target.id })
      } else if (options.melee.some(m => m.targetId === target.id)) {
        this.dispatch({ type: 'attack', stackId: options.stackId, targetId: target.id })
      }
      return
    }
    if (options.reachable.some(h => hexKey(h) === key)) {
      this.dispatch({ type: 'move', stackId: options.stackId, to: { col, row } })
    }
  }

  hoverHex(col: number, row: number): void {
    const stack = this.battle.stacks.find(s => s.pos.col === col && s.pos.row === row)
    this.inspectId = stack?.id ?? ''
  }

  wait(): void {
    if (this.isPlayerTurn) this.dispatch({ type: 'wait', stackId: this.activeId })
  }

  defend(): void {
    if (this.isPlayerTurn) this.dispatch({ type: 'defend', stackId: this.activeId })
  }

  restart(): void {
    clearTimeout(this.aiTimer)
    this.battle = createBattle(UNIT_TABLE, FIRST_BATTLE, Date.now())
    this.roster = rosterOf(this.battle)
    this.inspectId = ''
    this.scheduleAi()
  }

  /** Applies an action through the engine and hands over to the AI if it is its turn. */
  dispatch(action: Action): void {
    const result = applyAction(this.battle, action)
    if (!result.ok) {
      console.warn(result.error)
      return
    }
    this.battle = result.state
    this.scheduleAi()
  }

  /** Lets the AI play its stacks one by one, with a short delay so the player can follow. */
  scheduleAi(): void {
    clearTimeout(this.aiTimer)
    if (this.battle.winner || this.isPlayerTurn) return
    this.aiTimer = setTimeout(() => {
      const action = chooseAiAction(this.battle)
      if (action) this.dispatch(action)
    }, AI_DELAY_MS)
  }
}

function rosterOf(battle: BattleState): Record<string, { unitId: string; side: Side }> {
  return Object.fromEntries(battle.stacks.map(s => [s.id, { unitId: s.unitId, side: s.side }]))
}

const battleStore = new BattleStore()
// The AI may own the first turn (its fastest stack can outpace ours).
battleStore.scheduleAi()

export default battleStore
