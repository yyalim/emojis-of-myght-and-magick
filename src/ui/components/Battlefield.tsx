import { BLANK_IMG } from '../emoji'
import type { CellView } from '../stores/battle-store'

interface BattlefieldProps {
  cells: CellView[]
  cols: number
  rows: number
  onCellClick: (col: number, row: number) => void
  onCellHover: (col: number, row: number) => void
}

/**
 * The hex grid. Each hex is an absolutely positioned <button>, placed in units
 * of the CSS --hex-w/--hex-h variables (odd rows are shifted half a hex).
 * The unit image and count are always rendered (hidden on empty hexes by CSS)
 * rather than conditionally, to keep list items structurally identical.
 */
export default function Battlefield({ cells, cols, rows, onCellClick, onCellHover }: BattlefieldProps) {
  return (
    <div
      class="battlefield"
      style={{
        width: `calc(${cols + 0.5} * var(--hex-w))`,
        height: `calc(${(rows - 1) * 0.75 + 1} * var(--hex-h))`,
      }}
    >
      {cells.map(cell => (
        <button
          key={cell.key}
          type="button"
          class={`hex ${cell.stackId ? 'has-stack' : 'empty'} ${cell.highlight ? `hex-${cell.highlight}` : ''} ${cell.side ? `side-${cell.side}` : ''} ${cell.active ? 'hex-active' : ''} ${cell.inspected ? 'hex-inspected' : ''}`}
          style={{
            left: `calc(${cell.col + (cell.row % 2) * 0.5} * var(--hex-w))`,
            top: `calc(${cell.row * 0.75} * var(--hex-h))`,
          }}
          aria-label={cell.stackId ? `${cell.count} ${cell.emoji} at ${cell.col},${cell.row}` : `hex ${cell.col},${cell.row}`}
          click={() => onCellClick(cell.col, cell.row)}
          mouseenter={() => onCellHover(cell.col, cell.row)}
        >
          <img class="unit" src={cell.url || BLANK_IMG} alt={cell.emoji} draggable="false" />
          <span class="count">{cell.count}</span>
        </button>
      ))}
    </div>
  )
}
