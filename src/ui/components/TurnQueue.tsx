import type { QueueItemView } from '../stores/battle-store'

interface TurnQueueProps {
  items: QueueItemView[]
  round: number
}

/** Initiative bar: who acts this round, then a dimmed preview of next round. */
export default function TurnQueue({ items, round }: TurnQueueProps) {
  return (
    <div class="turn-queue" aria-label="Turn order">
      <span class="round">Round {round}</span>
      <ol class="queue-items">
        {items.map(item => (
          <li
            key={item.key}
            class={`queue-item side-${item.side} ${item.active ? 'is-active' : ''} ${item.nextRound ? 'is-next' : ''}`}
          >
            <img src={item.url} alt={item.emoji} draggable="false" />
            <span class="count">{item.count}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
