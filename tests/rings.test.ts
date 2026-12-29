import assert from "node:assert/strict"
import { test } from "node:test"
import { LEVELS, PLAY_HUB, RIM, makeRings, nextLevel, pick, position, ringCount, scatter } from "../src/lib/rules/rings.ts"

/** The disc's radius in pixels on a normal screen while playing. */
const RADIUS = 320

for (const level of LEVELS) {
  test(`1 to ${level}: every number appears once and none overlap, over many rounds`, () => {
    const rings = makeRings(ringCount(level), PLAY_HUB)
    for (let round = 0; round < 200; round++) {
      const cells = scatter(level)
      const values = cells.map((cell) => cell.value).sort((a, b) => a - b)
      assert.deepEqual(values, Array.from({ length: level }, (_, i) => i + 1))

      // Neighbours on one ring turn together, so checking one moment covers them all.
      const spots = cells.map((cell) => ({ ring: cell.ring, ...position(cell, rings, 0) }))
      for (const [i, a] of spots.entries()) {
        for (const b of spots.slice(i + 1)) {
          if (a.ring !== b.ring) continue
          const gap = Math.hypot(a.x - b.x, a.y - b.y) * RADIUS
          assert.ok(gap > 33, `numbers only ${gap.toFixed(1)} px apart`)
        }
      }
    }
  })
}

test("numbers are spread over the rings at random, not ring by ring", () => {
  const homes = new Set(Array.from({ length: 60 }, () => scatter(50).find((cell) => cell.value === 1)!.ring))
  assert.equal(homes.size, ringCount(50))
})

test("rings fill the space between hub and rim and turn in opposite directions", () => {
  const rings = makeRings(5, PLAY_HUB)
  assert.equal(rings[0]!.outer, RIM)
  assert.ok(Math.abs(rings.at(-1)!.inner - PLAY_HUB) < 1e-9)
  assert.ok(rings[0]!.spin < 0, "the outermost ring turns left")
  for (let i = 1; i < rings.length; i++) assert.ok(rings[i]!.spin * rings[i - 1]!.spin < 0)
})

test("the outermost ring moves left at the top of the disc", () => {
  const rings = makeRings(3, PLAY_HUB)
  const top = { value: 1, ring: 0, angle: -Math.PI / 2, drift: 0 }
  assert.ok(position(top, rings, 1).x < position(top, rings, 0).x)
})

test("a click picks the nearest number still to be found, where it is now", () => {
  const rings = makeRings(3, PLAY_HUB)
  const cells = scatter(25)
  for (const cell of cells) {
    const spot = position(cell, rings, 12.5)
    const near = { x: spot.x + 0.01, y: spot.y - 0.01 }
    assert.equal(pick(cells, rings, 12.5, 1, near, 0.06)?.value, cell.value)
    assert.notEqual(pick(cells, rings, 12.5, cell.value + 1, near, 0.06)?.value, cell.value)
  }
  assert.equal(pick(cells, rings, 12.5, 1, { x: 0, y: 0 }, 0.06), undefined)
})

test("the level after the last one does not exist", () => {
  assert.equal(nextLevel(25), 50)
  assert.equal(nextLevel(100), undefined)
})
