import type { Armies } from '../engine/types'

/**
 * The first battle: the player's Castle army (attacker) against the Necropolis AI (defender).
 * Sized so that in AI-vs-AI simulations the attacker wins roughly 70% of the time.
 */
export const FIRST_BATTLE: Armies = {
  attacker: [
    { unitId: 'swordsman', count: 15 },
    { unitId: 'archer', count: 20 },
    { unitId: 'dragon', count: 1 },
    { unitId: 'mage', count: 8 },
    { unitId: 'knight', count: 4 },
  ],
  defender: [
    { unitId: 'skeleton', count: 75 },
    { unitId: 'zombie', count: 38 },
    { unitId: 'vampire', count: 13 },
    { unitId: 'ghost', count: 19 },
    { unitId: 'lich', count: 8 },
  ],
}
