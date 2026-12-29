// Tower: slabs slide over the tower and fall when told to. What hangs over is cut off.

export interface Slab {
  x: number
  z: number
  width: number
  depth: number
}

export interface Tower {
  /** The highest one is last. */
  slabs: Slab[]
  /** Where the sliding one is along its way. */
  at: number
  way: 1 | -1
  /** Slabs in a row that fell exactly in place. */
  exact: number
}

export const BASE = 4
export const FULL = 104
export const HEIGHT = 18
const EDGE = 130
/** A miss smaller than this counts as none. */
const KIND = 4.5
const GROW = 6

export const startTower = (): Tower => ({
  slabs: Array.from({ length: BASE }, () => ({ x: 0, z: 0, width: FULL, depth: FULL })),
  at: -EDGE,
  way: 1,
  exact: 0,
})

/** Slabs come from the left and from behind by turns. */
export const axis = ({ slabs }: Tower): "x" | "z" => (slabs.length % 2 ? "x" : "z")
export const floors = ({ slabs }: Tower): number => slabs.length - BASE

export function slide(tower: Tower, seconds: number): void {
  tower.at += tower.way * (124 + tower.slabs.length * 4) * seconds
  if (Math.abs(tower.at) > EDGE) tower.way = tower.at > 0 ? -1 : 1
}

/** The sliding slab where it is now. */
export const sliding = (tower: Tower): Slab => ({ ...tower.slabs.at(-1)!, [axis(tower)]: tower.at })

export interface Landing {
  /** What stayed on the tower, unless it missed. */
  kept?: Slab
  /** What fell off, and to which side. */
  cut?: Slab
  side: number
}

export function land(tower: Tower): Landing {
  const top = tower.slabs.at(-1)!
  const along = axis(tower)
  const size = along === "x" ? "width" : "depth"
  const off = tower.at - top[along]
  const side = Math.sign(off)
  let kept: Slab = { ...top }
  let cut: Slab | undefined
  if (Math.abs(off) < KIND) {
    tower.exact++
    // From the third exact one on, the tower grows back.
    if (tower.exact >= 3) kept[size] = Math.min(FULL, top[size] + GROW)
  } else {
    tower.exact = 0
    const left = top[size] - Math.abs(off)
    if (left <= 2) return { cut: sliding(tower), side }
    kept = { ...top, [size]: left, [along]: top[along] + off / 2 }
    cut = { ...kept, [size]: Math.abs(off), [along]: kept[along] + (side * (left + Math.abs(off))) / 2 }
  }
  tower.slabs.push(kept)
  tower.at = -EDGE
  tower.way = 1
  return { kept, cut, side }
}
