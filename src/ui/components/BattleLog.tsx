import { BLANK_IMG } from '../emoji'
import type { LogLineView } from '../stores/battle-store'

interface BattleLogProps {
  lines: LogLineView[]
}

/**
 * Battle log, newest entry on top.
 * Note: no `{cond && <el/>}` inside the .map() item. With @geajs/core 1.5.1 a
 * conditional element before a text node in a keyed list item throws when new
 * items are created, so the icon is always rendered and hidden via CSS instead.
 */
export default function BattleLog({ lines }: BattleLogProps) {
  return (
    <section class="panel battle-log">
      <h2>Battle log</h2>
      <ol>
        {lines.map(line => (
          <li key={line.key} class={`log-${line.kind} ${line.side ? `side-${line.side}` : ''} ${line.url ? '' : 'no-icon'}`}>
            <img src={line.url || BLANK_IMG} alt="" draggable="false" />
            <span>{line.text}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
