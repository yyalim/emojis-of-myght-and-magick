import type { StackInfoView } from '../stores/battle-store'

interface StackInfoProps {
  info: StackInfoView | null
}

/** Stats of the hovered stack, or of the active stack when nothing is hovered. */
export default function StackInfo({ info }: StackInfoProps) {
  return (
    <section class="panel stack-info">
      {info && (
        <div class={`stack-card side-${info.side}`}>
          <header>
            <img src={info.url} alt={info.emoji} draggable="false" />
            <div>
              <h2>
                {info.count} {info.name}
              </h2>
              <p class="kind">{info.kind}</p>
            </div>
          </header>
          <dl>
            <dt>Attack</dt>
            <dd>{info.attack}</dd>
            <dt>Defense</dt>
            <dd>{info.defense}</dd>
            <dt>Damage</dt>
            <dd>{info.damage}</dd>
            <dt>Speed</dt>
            <dd>{info.speed}</dd>
            <dt>Health</dt>
            <dd>{info.hpText}</dd>
            <dt>Shots</dt>
            <dd>{info.shots || '—'}</dd>
          </dl>
          <p class="status">{info.status}</p>
        </div>
      )}
    </section>
  )
}
