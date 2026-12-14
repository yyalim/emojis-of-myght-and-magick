# Emojis of Myght and Magick

A turn-based fantasy battle game where every unit and tile is an emoji. Milestone 1 is a single battle screen: the
Castle army (you) against the Necropolis (AI) on an 11×9 hex field.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine + data tests (Vitest)
npm run build    # type-check + production build
```

## Layout

| Path          | What                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------ |
| `src/engine/` | Framework-free rules: hex math, turn order, movement, combat, AI. Pure functions, no Gea. |
| `src/data/`   | Units, factions and starting armies as plain data.                                         |
| `src/ui/`     | Gea store and components. The only place that imports `@geajs/core`.                      |

The engine's entry point is `applyAction(state, action) → { ok, state }`. It never mutates its input, and the RNG state
is part of `BattleState`, so a battle can be replayed from its seed and actions.

## Rules

- **Turn order:** each round is sorted by speed, fastest first. Ties go to the attacker, then army slot. *Wait* sends a
  stack to the back of the round once per round. *Defend* gives +20% defense until the stack's next turn.
- **Movement:** BFS over hexes, 1 step per hex, up to speed. Walkers path around stacks; `flying` units ignore them.
- **Melee:** move next to an enemy and strike in one action. **Ranged:** shoot anyone unless an enemy is adjacent. A
  ranged unit fighting in melee deals half damage. Shots never get retaliation.
- **Damage:** `count × roll(min..max) × modifier`. The modifier is +5% per point of attack over defense (capped at
  +300%) or −2.5% per point of defense over attack (capped at −70%), and the result is at least 1.
- **Retaliation:** once per round, if the defender survives. `noRetaliation` attackers are never struck back.
- **AI:** shoot or attack the reachable enemy with the least total HP; otherwise move toward the nearest enemy.

## Gea notes (for readers new to Gea)

- **One store, many getters.** `ui/stores/battle-store.ts` is a `Store` subclass exported as a singleton (Gea's
  convention). It holds one reactive field, `battle`. Each action replaces it wholesale with the engine's result
  (`this.battle = result.state`). The view data (`cells`, `queue`, `info`, `logLines`) are getters. Gea's compiler
  sees that templates read them and re-runs them when `battle` changes, so there is no manual subscription code.
- **Only `App` reads the store.** Children are function components that receive plain data and callbacks as props,
  as the Gea docs recommend. That keeps them presentational.
- **JSX differences from React:** `class` instead of `className`; native event names (`click`, `mouseenter`);
  `.map()` lists need a `key`; components must be `export default`.
- **Inline styles:** the TypeScript JSX types accept only style *objects*, not strings, so hex positions use
  `style={{ left: 'calc(…)' }}`.
- **Workaround:** in `@geajs/core` 1.5.1, a conditional element (`{cond && <img/>}`) placed before a text node inside a
  keyed `.map()` item throws `Cannot set properties of null (setting 'nodeValue')` when new items are added. List
  items here therefore always render the same elements and hide the unused ones with CSS (see `BattleLog.tsx`).
- **Emojis** are Twemoji SVGs from `@twemoji/svg`, imported per emoji in `ui/emoji.ts`, so every platform shows the
  same art. Vite inlines these small files into the bundle.
