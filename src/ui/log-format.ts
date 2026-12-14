import type { BattleState, LogEntry, Side } from '../engine'

type Roster = Record<string, { unitId: string; side: Side }>

/**
 * Turns a structured engine log entry into a sentence for the battle log.
 * Plain text only: the UI shows the acting unit's (bundled) emoji next to it,
 * so no native emoji glyphs end up in the page.
 */
export function formatLog(entry: LogEntry, battle: BattleState, roster: Roster): string {
  const name = (id: string) => {
    const unit = battle.units[roster[id]?.unitId ?? '']
    return unit ? unit.name : id
  }
  switch (entry.kind) {
    case 'round':
      return `— Round ${entry.round} —`
    case 'move':
      return `${name(entry.stackId)} move.`
    case 'damage': {
      const verb = entry.retaliation ? 'strike back at' : entry.ranged ? 'shoot' : 'attack'
      const kills = entry.killed > 0 ? `, ${entry.killed} perish` : ''
      return `${name(entry.attackerId)} ${verb} ${name(entry.targetId)} for ${entry.damage} damage${kills}.`
    }
    case 'death':
      return `${name(entry.stackId)} are wiped out!`
    case 'wait':
      return `${name(entry.stackId)} wait.`
    case 'defend':
      return `${name(entry.stackId)} defend.`
    case 'end':
      return entry.winner === 'attacker' ? 'Victory! The Castle army holds the field.' : 'Defeat! The undead prevail.'
  }
}

/** The stack whose unit icon is shown next to a log line, if any. */
export function logActor(entry: LogEntry): string | undefined {
  switch (entry.kind) {
    case 'damage':
      return entry.attackerId
    case 'move':
    case 'death':
    case 'wait':
    case 'defend':
      return entry.stackId
    default:
      return undefined
  }
}
