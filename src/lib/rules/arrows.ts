// Arrows: a board full of arrows that fly out the way they point, if nothing is in their way.

import { any, below, type Random, shuffle } from "./luck.ts"

type Step = [x: number, y: number]

export interface Arrow {
  /** Its squares, the head last. */
  squares: Step[]
  way: Step
}

/** The boards of a round. */
export const BOARDS = [6, 8, 10]
/** Seconds that a blocked arrow costs. */
export const PENALTY = 5
const WAYS: Step[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
const TRIES = 1200

/**
 * Every arrow is added with a free way out past the ones before it,
 * so taking them away in the opposite order always works.
 */
export function makeArrows(across: number, random: Random): Arrow[] {
  const taken = new Set<number>()
  const key = ([x, y]: Step) => y * across + x
  const inside = ([x, y]: Step) => x >= 0 && y >= 0 && x < across && y < across
  const arrows: Arrow[] = []
  const enough = across * across * 0.92
  for (let attempt = 0; attempt < TRIES && taken.size < enough; attempt++) {
    const way = any(WAYS, random)
    const head: Step = [below(across, random), below(across, random)]
    if (taken.has(key(head))) continue
    const out = new Set<number>()
    for (let at: Step = [head[0] + way[0], head[1] + way[1]]; inside(at); at = [at[0] + way[0], at[1] + way[1]]) out.add(key(at))
    if ([...out].some((square) => taken.has(square))) continue

    const body: Step[] = [head]
    const own = new Set([key(head)])
    let straight: Step = [-way[0], -way[1]]
    for (let more = attempt > TRIES / 2 ? 1 + below(3, random) : 2 + below(5, random); more > 0; more--) {
      const [x, y] = body.at(-1)!
      // Right behind the head it stays straight, further back it may turn.
      const ways = body.length === 1 ? [straight] : random() < 0.55 ? [straight, ...shuffle([...WAYS], random)] : shuffle([...WAYS], random)
      const step = ways.find(([dx, dy]) => {
        const next: Step = [x + dx, y + dy]
        return inside(next) && !taken.has(key(next)) && !own.has(key(next)) && !out.has(key(next))
      })
      if (!step) break
      straight = step
      body.push([x + step[0], y + step[1]])
      own.add(key(body.at(-1)!))
    }
    if (body.length < 2) continue
    for (const square of own) taken.add(square)
    arrows.push({ squares: body.reverse(), way })
  }
  return arrows
}

/** Whether an arrow can leave past all the others. */
export function isFree(arrow: Arrow, all: Arrow[], across: number): boolean {
  const others = new Set(all.filter((other) => other !== arrow).flatMap(({ squares }) => squares.map(([x, y]) => y * across + x)))
  let [x, y] = arrow.squares.at(-1)!
  while (true) {
    x += arrow.way[0]
    y += arrow.way[1]
    if (x < 0 || y < 0 || x >= across || y >= across) return true
    if (others.has(y * across + x)) return false
  }
}
