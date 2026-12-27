import assert from "node:assert/strict"
import { test } from "node:test"
import type { Round } from "../src/lib/game.ts"
import { average, best, clock, dayPart, isBetter, pace, paceByDayPart } from "../src/lib/stats.ts"

const round = (change: Partial<Round>): Round => ({
  game: "rings",
  goal: 3,
  at: new Date(2026, 11, 27, 9).getTime(),
  level: 25,
  found: 25,
  ms: 50_000,
  mistakes: 0,
  cleared: true,
  ...change,
})

test("pace is numbers per minute", () => {
  assert.equal(pace(round({ found: 25, ms: 50_000 })), 30)
  assert.equal(pace(round({ found: 0, ms: 90_000 })), 0)
  assert.equal(pace(round({ found: 0, ms: 0 })), 0)
})

test("a cleared round beats an uncleared one, then time or distance decides", () => {
  const slow = round({ ms: 80_000 })
  const fast = round({ ms: 40_000 })
  const short = round({ found: 9, ms: 90_000, cleared: false })
  const far = round({ found: 24, ms: 90_000, cleared: false })
  assert.equal(best([far, slow, fast, short]), fast)
  assert.equal(best([short, far]), far)
  assert.equal(best([]), undefined)
  assert.equal(isBetter(slow, slow), false, "equalling the best is not a new best")
})

test("hours fall in the right part of the day", () => {
  const names = [0, 4, 5, 11, 12, 16, 17, 21, 22, 23].map(dayPart)
  assert.deepEqual(names, [3, 3, 0, 0, 1, 1, 2, 2, 3, 3])
})

test("pace by part of day averages only that part", () => {
  const parts = paceByDayPart([
    round({ ms: 50_000 }),
    round({ ms: 75_000 }),
    round({ at: new Date(2026, 11, 27, 2).getTime(), ms: 60_000 }),
  ])
  assert.deepEqual(parts, [
    { rounds: 2, pace: 25 },
    { rounds: 0, pace: 0 },
    { rounds: 0, pace: 0 },
    { rounds: 1, pace: 25 },
  ])
  assert.equal(average([]), 0)
})

test("times read naturally, also when rounding reaches a full minute", () => {
  assert.equal(clock(48_230), "48.2 s")
  assert.equal(clock(59_970), "1:00.0")
  assert.equal(clock(72_440), "1:12.4")
  assert.equal(clock(90_000), "1:30.0")
})
