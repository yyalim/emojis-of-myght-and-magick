import { Component } from '@geajs/core'
import { emojiUrl } from '../emoji'
import battleStore from '../stores/battle-store'
import Battlefield from './Battlefield'
import BattleLog from './BattleLog'
import ResultOverlay from './ResultOverlay'
import StackInfo from './StackInfo'
import TurnQueue from './TurnQueue'

const SWORDS = emojiUrl('⚔️')
const SHIELD = emojiUrl('🛡️')
const HOURGLASS = emojiUrl('⏳')

/**
 * Root component. It is the only component that reads the store; children get
 * plain data and callbacks as props (Gea's recommended data flow).
 */
export default class App extends Component {
  template() {
    const { cells, queue, round, info, logLines, isPlayerTurn, canWait, winner } = battleStore
    const { cols, rows } = battleStore.battle.config
    return (
      <div class="app">
        <header class="top-bar">
          <h1>
            <img src={SWORDS} alt="" /> Emojis of Myght and Magick
          </h1>
          <TurnQueue items={queue} round={round} />
        </header>

        <main class="layout">
          <div class="field-wrap">
            <Battlefield
              cells={cells}
              cols={cols}
              rows={rows}
              onCellClick={(col: number, row: number) => battleStore.clickHex(col, row)}
              onCellHover={(col: number, row: number) => battleStore.hoverHex(col, row)}
            />
            <div class="actions">
              <span class="turn-hint">{isPlayerTurn ? 'Your move' : winner ? 'Battle over' : 'Enemy is thinking…'}</span>
              <button type="button" class="button" disabled={!canWait} click={() => battleStore.wait()}>
                <img src={HOURGLASS} alt="" /> Wait
              </button>
              <button type="button" class="button" disabled={!isPlayerTurn} click={() => battleStore.defend()}>
                <img src={SHIELD} alt="" /> Defend
              </button>
            </div>
          </div>

          <aside class="side">
            <StackInfo info={info} />
            <BattleLog lines={logLines} />
          </aside>
        </main>

        {winner && <ResultOverlay victory={winner === 'attacker'} onRestart={() => battleStore.restart()} />}
      </div>
    )
  }
}
