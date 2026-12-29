import assert from "node:assert/strict"
import { test } from "node:test"
import * as align from "../src/lib/rules/align.ts"
import * as arrows from "../src/lib/rules/arrows.ts"
import * as belt from "../src/lib/rules/belt.ts"
import { seeded } from "../src/lib/rules/luck.ts"
import * as path from "../src/lib/rules/path.ts"
import * as pour from "../src/lib/rules/pour.ts"
import * as stars from "../src/lib/rules/stars.ts"

/** A year of daily boards. */
const DAYS = Array.from({ length: 365 }, (_, day) => `day ${day}`)

test("path: every board can be solved by its own line", () => {
  for (const day of DAYS) {
    const board = path.makePath(seeded(day))
    assert.equal(new Set(board.answer).size, path.SQUARES)
    assert.equal(board.stops.get(board.answer[0]!), 1)
    assert.equal(board.stops.get(board.answer.at(-1)!), path.STOPS)
    let line = [board.answer[0]!]
    for (const square of board.answer.slice(1)) {
      const next = path.step(line, square, board)
      assert.ok(next, `stuck after ${line.length} squares`)
      line = next
    }
    assert.ok(path.isSolved(line))
  }
})

test("path: the line cannot cross itself, jump, skip a number or go on after the last one", () => {
  const board: path.Path = { answer: [], stops: new Map([[0, 1], [2, 3], [7, 2], [12, 8]]) }
  assert.deepEqual(path.step([0], 1, board), [0, 1])
  assert.equal(path.step([0], 8, board), null, "not a neighbour")
  assert.equal(path.step([0, 1], 2, board), null, "3 comes after 2")
  assert.deepEqual(path.step([0, 1, 7, 8], 2, board), [0, 1, 7, 8, 2])
  assert.equal(path.step([0, 1, 7, 6], 0, board), null, "its own line")
  assert.deepEqual(path.step([0, 1, 7], 1, board), [0, 1], "going back takes a square away")
  assert.equal(path.step([12], 13, board), null, "8 is the end")
  assert.equal(path.step([5], 6, board), null, "the end of a row is not beside the next one")
  assert.deepEqual(path.reach([6], 10, { answer: [], stops: new Map() }), [6, 7, 8, 9, 10], "a fast mouse")
  assert.deepEqual(path.reach([6], 13, { answer: [], stops: new Map() }), [6], "not around a corner")
})

test("stars: every board has exactly one solution", () => {
  for (const day of DAYS) {
    const { zones, answer } = stars.makeStars(seeded(day))
    assert.equal(new Set(zones).size, stars.SIDE)
    assert.equal(stars.solutions(zones), 1)
    assert.ok(stars.isSolved(zones, answer))
    assert.ok(!stars.isSolved(zones, answer.slice(1)))
  }
})

test("stars: two of them clash in a row, a column, a color or side by side", () => {
  const zones = Array.from({ length: 36 }, (_, square) => square)
  zones[35] = 0
  assert.ok(stars.clash(zones, 0, 3), "same row")
  assert.ok(stars.clash(zones, 0, 18), "same column")
  assert.ok(stars.clash(zones, 0, 7), "touching at a corner")
  assert.ok(stars.clash(zones, 0, 35), "same color")
  assert.ok(!stars.clash(zones, 0, 8))
  assert.ok(!stars.clash(zones, 5, 12), "the end of a row is not beside the next one")
})

test("align: no board starts solved, and turning from the outside in solves every one", () => {
  for (const day of DAYS) {
    let turned = align.mixRings(seeded(day))
    assert.ok(turned.every((angle) => angle % 360 !== 0))
    assert.ok(!align.isWhole(turned))
    for (const ring of turned.keys()) turned = align.turnRing(turned, ring, -turned[ring]!)
    assert.ok(align.isWhole(turned))
  }
  assert.deepEqual(align.turnRing([0, 0, 0, 0, 0], 1, 30), [0, 30, -30, 0, 0])
  assert.deepEqual([0, 42, 43, 80, 148, 149].map(align.ringAt), [4, 4, 3, 2, 0, -1])
})

test("arrows: every board can be emptied, whichever free arrow goes first", () => {
  for (const day of DAYS.slice(0, 80)) {
    const random = seeded(day)
    for (const across of arrows.BOARDS) {
      let left = arrows.makeArrows(across, random)
      const squares = left.flatMap(({ squares }) => squares.map(([x, y]) => y * across + x))
      assert.equal(new Set(squares).size, squares.length, "arrows share a square")
      assert.ok(squares.length > across * across * 0.6, `only ${squares.length} of ${across * across} squares are used`)
      while (left.length) {
        const free = left.filter((arrow) => arrows.isFree(arrow, left, across))
        assert.ok(free.length, "no arrow can leave")
        const goes = free[Math.floor(random() * free.length)]
        left = left.filter((arrow) => arrow !== goes)
      }
    }
  }
})

test("pour: every deal can be sorted, and no water is lost on the way", () => {
  for (const day of DAYS.slice(0, 120)) {
    let glasses = pour.mixGlasses(seeded(day))
    const all = glasses.flat().toSorted().join("")
    assert.equal(all.length, pour.COLORS * pour.FULL)
    for (const [from, to] of pour.sortGlasses(glasses)!) {
      assert.ok(pour.canPour(glasses, from, to))
      glasses = pour.pour(glasses, from, to)
      assert.equal(glasses.flat().toSorted().join(""), all)
      assert.ok(glasses.every((glass) => glass.length <= pour.FULL))
    }
    assert.ok(pour.isSorted(glasses))
  }
})

test("belt: every picture can be cleared, whatever order the shooters go in", () => {
  for (const day of DAYS.slice(0, 40)) {
    const random = seeded(day)
    const pictures = belt.pickPictures(random)
    assert.equal(new Set(pictures).size, belt.PICTURES)
    for (const picture of pictures) {
      const game = belt.startBelt(picture, random)
      assert.ok(game.squares.length >= 50, `only ${game.squares.length}`)
      assert.equal(game.rows.flat().reduce((sum, { shots }) => sum + shots, 0), game.squares.length, "a shot for every square")
      let seconds = 0
      while (game.squares.length) {
        belt.sendOff(game, Math.floor(random() * belt.ROWS))
        belt.stepBelt(game, 1 / 60)
        seconds += 1 / 60
        assert.ok(seconds < 180, `${game.squares.length} squares of picture ${picture} are still there`)
      }
      assert.ok(game.rows.flat().length + game.riders.length <= 1, "nobody is left waiting")
    }
  }
})
