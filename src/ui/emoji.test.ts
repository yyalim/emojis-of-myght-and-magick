import { describe, expect, it } from 'vitest'
import { FACTIONS } from '../data/factions'
import { UNITS } from '../data/units'
import { emojiUrl, twemojiCode } from './emoji'

describe('twemoji helper', () => {
  it('builds Twemoji file names', () => {
    expect(twemojiCode('🐉')).toBe('1f409')
    expect(twemojiCode('🗡️')).toBe('1f5e1')
    expect(twemojiCode('☠️')).toBe('2620')
    expect(twemojiCode('🧙‍♂️')).toBe('1f9d9-200d-2642-fe0f')
  })

  it('bundles every unit and faction emoji', () => {
    for (const unit of Object.values(UNITS)) expect(emojiUrl(unit.emoji), unit.id).toBeDefined()
    for (const faction of Object.values(FACTIONS)) expect(emojiUrl(faction.emoji), faction.id).toBeDefined()
  })
})
