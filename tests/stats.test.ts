import assert from "node:assert/strict"
import { test } from "node:test"
import type { Round } from "../src/lib/games.ts"
import { average, averageText, best, brief, byDayPart, charted, clock, dayPart, isBetter, nearMiss, pace, score } from "../src/lib/stats.ts"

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

test("parts of the day are compared with the average of the same game", () => {
  const night = new Date(2026, 11, 27, 2).getTime()
  const rounds = [
    round({ game: "echo", level: 1, found: 6, cleared: false }),
    round({ game: "echo", level: 1, found: 2, cleared: false, at: night }),
    round({ game: "path", level: 1, found: 1, ms: 30_000 }),
    round({ game: "path", level: 1, found: 1, ms: 60_000, at: night }),
  ]
  const parts = byDayPart(rounds, rounds)
  assert.deepEqual(parts.map(({ rounds }) => rounds), [2, 0, 0, 2])
  assert.equal(Math.round(parts[0]!.index), 142, "150 in Echo and 133 in Path")
  assert.equal(Math.round(parts[3]!.index), 58, "50 in Echo and 67 in Path")
  assert.equal(parts[1]!.index, 0)
  assert.equal(byDayPart([round({ found: 0, cleared: false })], [round({ found: 0, cleared: false })])[0]!.index, 100)
  assert.equal(average([]), 0)
})

test("a score is a time once everything is done, else how far it got", () => {
  assert.equal(score(round({ ms: 41_230 })), "41.2 s")
  assert.equal(score(round({ found: 18, cleared: false })), "18 of 25")
  assert.equal(score(round({ game: "follow", level: 1, found: 1, cleared: false })), "1 gem")
  assert.equal(score(round({ game: "sums", level: 1, found: 9, cleared: false })), "9 solved")
  assert.equal(score(round({ game: "path", level: 1, found: 1, ms: 65_000 })), "1:05.0")
})

test("charts and averages follow what a game is about", () => {
  assert.equal(charted(round({ ms: 50_000 })), 30)
  assert.equal(charted(round({ game: "stars", ms: 42_000 })), 42)
  assert.equal(charted(round({ game: "ink", found: 38, cleared: false })), 38)
  assert.equal(averageText("rings", [round({ ms: 50_000 })]), "30")
  assert.equal(averageText("stars", [round({ game: "stars", ms: 40_000 }), round({ game: "stars", ms: 50_000 })]), "45.0 s")
  assert.equal(averageText("ink", [38, 41].map((found) => round({ game: "ink", found, cleared: false }))), "39.5")
  assert.equal(averageText("ink", []), "-")
})

test("times read naturally, also when rounding reaches a full minute", () => {
  assert.equal(clock(48_230), "48.2 s")
  assert.equal(clock(59_970), "1:00.0")
  assert.equal(clock(72_440), "1:12.4")
  assert.equal(clock(90_000), "1:30.0")
})

test("percentages are saved in tenths", () => {
  const slice = (found: number) => round({ game: "slice", level: 1, found, cleared: false })
  assert.equal(score(slice(975)), "97.5%")
  assert.equal(brief(slice(1000)), "100%")
  assert.equal(charted(slice(975)), 97.5)
  assert.equal(averageText("slice", [slice(960), slice(980)]), "97.0%")
  assert.equal(nearMiss(slice(960), slice(975)), "Only 1.5% short of your best")
})

test("a near miss is told, a far one is not", () => {
  const pins = (found: number) => round({ game: "pins", level: 1, found, cleared: false })
  assert.equal(nearMiss(pins(29), pins(30)), "Only 1 pin short of your best")
  assert.equal(nearMiss(pins(30), pins(30)), "Same as your best")
  assert.equal(nearMiss(pins(10), pins(30)), undefined)
  const path = (ms: number) => round({ game: "path", level: 1, found: 1, ms })
  assert.equal(nearMiss(path(41_500), path(40_000)), "Only 1.5 s behind your best")
  assert.equal(nearMiss(path(80_000), path(40_000)), undefined)
  const ink = (found: number) => round({ game: "ink", level: 2, found, cleared: false })
  assert.equal(nearMiss(ink(29), ink(30)), "Only 1 short of your best", "without a unit that says nothing here")
})
