/**
 * Emoji → bundled Twemoji SVG. Only the emojis listed here are bundled, so
 * every platform shows the same artwork. Add an import when data or UI needs
 * a new emoji (src/ui/emoji.test.ts fails if a unit's emoji is missing).
 */
import dragon from '@twemoji/svg/1f409.svg?url'
import horse from '@twemoji/svg/1f40e.svg?url'
import skull from '@twemoji/svg/1f480.svg?url'
import ghost from '@twemoji/svg/1f47b.svg?url'
import bat from '@twemoji/svg/1f987.svg?url'
import zombie from '@twemoji/svg/1f9df.svg?url'
import mage from '@twemoji/svg/1f9d9.svg?url'
import dagger from '@twemoji/svg/1f5e1.svg?url'
import bow from '@twemoji/svg/1f3f9.svg?url'
import skullCrossbones from '@twemoji/svg/2620.svg?url'
import castle from '@twemoji/svg/1f3f0.svg?url'
import coffin from '@twemoji/svg/26b0.svg?url'
import swords from '@twemoji/svg/2694.svg?url'
import shield from '@twemoji/svg/1f6e1.svg?url'
import hourglass from '@twemoji/svg/23f3.svg?url'
import trophy from '@twemoji/svg/1f3c6.svg?url'
import headstone from '@twemoji/svg/1faa6.svg?url'
import target from '@twemoji/svg/1f3af.svg?url'
import repeat from '@twemoji/svg/1f501.svg?url'
import heart from '@twemoji/svg/2764.svg?url'
import boom from '@twemoji/svg/1f4a5.svg?url'
import footprints from '@twemoji/svg/1f463.svg?url'

const ASSETS: Record<string, string> = {
  '1f409': dragon,
  '1f40e': horse,
  '1f480': skull,
  '1f47b': ghost,
  '1f987': bat,
  '1f9df': zombie,
  '1f9d9': mage,
  '1f5e1': dagger,
  '1f3f9': bow,
  '2620': skullCrossbones,
  '1f3f0': castle,
  '26b0': coffin,
  '2694': swords,
  '1f6e1': shield,
  '23f3': hourglass,
  '1f3c6': trophy,
  '1faa6': headstone,
  '1f3af': target,
  '1f501': repeat,
  '2764': heart,
  '1f4a5': boom,
  '1f463': footprints,
}

/**
 * Twemoji's file name for an emoji: lowercase hex code points joined by "-".
 * The FE0F variation selector is dropped unless the emoji is a ZWJ sequence,
 * matching how Twemoji names its files ("🗡️" → "1f5e1").
 */
export function twemojiCode(emoji: string): string {
  const points = [...emoji].map(c => c.codePointAt(0)!.toString(16))
  const isZwjSequence = points.includes('200d')
  return (isZwjSequence ? points : points.filter(p => p !== 'fe0f')).join('-')
}

/** URL of the bundled SVG, or undefined if the emoji is not bundled. */
export function emojiUrl(emoji: string): string | undefined {
  return ASSETS[twemojiCode(emoji)]
}

/** Transparent 1×1 GIF, used where an <img> must exist but shows nothing. */
export const BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
