import assert from "node:assert/strict"
import { test } from "node:test"
import type { Round } from "../src/lib/games.ts"
import { weekStart } from "../src/lib/plan.ts"
import { report } from "../src/lib/week.ts"

const round = (day: number, change: Partial<Round> = {}, hour = 9): Round => ({
  game: "rings",
  at: new Date(2026, 11, day, hour).getTime(),
  level: 25,
  found: 25,
  ms: 50_000,
  mistakes: 0,
  cleared: true,
  goal: 1,
  ...change,
})

test("weeks start on Monday", () => {
  for (const day of [21, 24, 27]) assert.equal(weekStart(new Date(2026, 11, day, 23, 59)).getDate(), 21)
  assert.equal(weekStart(new Date(2026, 11, 28)).getDate(), 28)
  assert.equal(weekStart(new Date(2027, 0, 1)).getDate(), 28, "across the new year")
})

test("a week is set next to the one before it", () => {
  const rounds = [
    round(13), // the Sunday before both weeks
    round(14, { ms: 60_000 }),
    round(20, { found: 10, ms: 90_000, cleared: false, goal: 2 }),
    round(21, { ms: 75_000 }),
    round(21, { ms: 40_000 }),
    round(27, { level: 50, found: 30, ms: 90_000, cleared: false }, 20),
    round(27, { game: "echo", level: 1, found: 7, ms: 35_000, cleared: false }, 21),
    round(28), // the Monday after
  ]
  const week = report(rounds, new Date(2026, 11, 21))
  assert.deepEqual(week.rounds, { now: 4, before: 2 })
  assert.deepEqual(week.minutes, { now: 4, before: 3 })
  assert.deepEqual(week.goalDays, { now: 2, before: 1 })
  assert.deepEqual(week.days.map(({ now }) => now), [2, 0, 0, 0, 0, 0, 2])
  assert.deepEqual(week.days.map(({ before }) => before), [1, 0, 0, 0, 0, 0, 1])

  assert.deepEqual(week.games.map(({ game, level }) => [game, level]), [["rings", 25], ["echo", 1]], "at the level played most")
  const [rings, echo] = week.games
  assert.deepEqual(rings!.rounds, { now: 3, before: 2 })
  assert.equal(rings!.best.now?.ms, 40_000)
  assert.equal(rings!.best.before?.ms, 60_000)
  assert.equal(echo!.best.now?.found, 7)
  assert.equal(echo!.best.before, undefined)
  assert.deepEqual(week.parts?.map(({ rounds }) => rounds), [2, 0, 2, 0])
})

test("an empty week has nothing to compare", () => {
  const week = report([], new Date(2026, 11, 21))
  assert.deepEqual([week.rounds, week.games, week.parts], [{ now: 0, before: 0 }, [], null])
})
