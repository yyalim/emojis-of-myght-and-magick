import { emojiUrl } from '../emoji'

interface ResultOverlayProps {
  victory: boolean
  onRestart: () => void
}

const TROPHY = emojiUrl('🏆')
const HEADSTONE = emojiUrl('🪦')

/** Win/lose screen shown over the battlefield once one army is wiped out. */
export default function ResultOverlay({ victory, onRestart }: ResultOverlayProps) {
  return (
    <div class="overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div class={`result ${victory ? 'result-win' : 'result-lose'}`}>
        <img src={victory ? TROPHY : HEADSTONE} alt="" draggable="false" />
        <h2 id="result-title">{victory ? 'Victory!' : 'Defeat'}</h2>
        <p>{victory ? 'The undead are routed. Glory to the Castle!' : 'Your army has fallen to the Necropolis.'}</p>
        <button type="button" class="button" click={onRestart}>
          Fight again
        </button>
      </div>
    </div>
  )
}
