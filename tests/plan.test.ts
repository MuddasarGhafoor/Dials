import assert from "node:assert/strict"
import { test } from "node:test"
import type { Round } from "../src/lib/game.ts"
import { addDays, DEFAULTS, metGoal, readSettings, type Settings, streak, today } from "../src/lib/plan.ts"

/** Monday, December 28, 2026. */
const at = (day: number, hour = 12, minute = 0) => new Date(2026, 11, day, hour, minute)
const round = (when: Date, goal = 3): Round => ({
  game: "rings",
  at: when.getTime(),
  level: 25,
  found: 25,
  ms: 50_000,
  mistakes: 0,
  cleared: true,
  goal,
})
const day = (date: number, count: number, goal = 3) =>
  Array.from({ length: count }, (_, index) => round(at(date, 9, index * 5), goal))
const settings = (change: Partial<Settings> = {}): Settings => ({ ...DEFAULTS, ...change })

test("settings that are missing or odd fall back, good ones stay", () => {
  assert.deepEqual(readSettings(null), DEFAULTS)
  assert.deepEqual(readSettings({ goal: 0, days: ["rings"], times: "10:00", theme: "pink", level: 30 }), DEFAULTS)
  const own = settings({ goal: 5, days: [null, "rings", "rings", null, "rings", "rings", null], theme: "dark", level: 100 })
  assert.deepEqual(readSettings(JSON.parse(JSON.stringify(own))), own)
  assert.deepEqual(readSettings({ times: ["16:00", "25:00", "09:30", "16:00", 5] }).times, ["09:30", "16:00"])
  assert.deepEqual(readSettings({ times: [] }).times, [], "no set times is a choice too")
  assert.deepEqual(readSettings({ days: ["chess", "rings", null, null, null, null, null] }).days[0], null)
})

test("the streak counts days on goal and is not broken by today", () => {
  const rounds = [...day(25, 3), ...day(26, 4), ...day(27, 3), ...day(28, 1)]
  assert.deepEqual(streak(rounds, settings(), at(28)), { current: 3, longest: 3 })
  assert.deepEqual(streak([...rounds, ...day(28, 2)], settings(), at(28)), { current: 4, longest: 4 })
})

test("a missed day ends the streak, the longest one stays", () => {
  const rounds = [...day(20, 3), ...day(21, 3), ...day(22, 3), ...day(24, 3), ...day(25, 2), ...day(27, 3)]
  assert.deepEqual(streak(rounds, settings(), at(28)), { current: 1, longest: 3 })
  assert.deepEqual(streak([], settings(), at(28)), { current: 0, longest: 0 })
})

test("days off are passed over", () => {
  // December 26 and 27, 2026 are a Saturday and a Sunday.
  const weekdays = settings({ days: [null, "rings", "rings", "rings", "rings", "rings", null] })
  const rounds = [...day(24, 3), ...day(25, 3), ...day(28, 3)]
  assert.equal(streak(rounds, weekdays, at(28)).current, 3)
  assert.equal(streak(rounds, settings(), at(28)).current, 1)
})

test("past days keep the goal they were played with", () => {
  const rounds = [...day(26, 2, 2), ...day(27, 2, 2)]
  assert.ok(metGoal(day(26, 2, 2)))
  assert.ok(!metGoal(day(26, 2, 3)))
  assert.equal(streak(rounds, settings({ goal: 5 }), at(28)).current, 2)
})

test("days are counted right when the clocks change", () => {
  for (const start of [new Date(2026, 2, 1), new Date(2026, 9, 1)]) {
    for (let count = 0; count < 45; count++) {
      const next = addDays(start, count)
      assert.equal(next.getHours(), 0)
      assert.equal(addDays(next, 1).getDate(), new Date(next.getFullYear(), next.getMonth(), next.getDate() + 1).getDate())
    }
  }
})

test("a set time asks for a round until one is played", () => {
  const plan = settings({ times: ["10:00", "16:00"] })
  const before = today([], plan, at(28, 9))
  assert.equal(before.due, false)
  assert.equal(before.next?.getHours(), 10)

  const after = today([], plan, at(28, 10, 0))
  assert.equal(after.due, true)
  assert.equal(after.next?.getHours(), 16)

  assert.equal(today([round(at(28, 9, 50))], plan, at(28, 11)).due, true, "a round before the set time does not count")
  assert.equal(today([round(at(28, 10, 5))], plan, at(28, 11)).due, false)
  assert.equal(today([round(at(28, 10, 5))], plan, at(28, 16, 1)).due, true)
})

test("nothing is asked once the goal is met, on a day off or after midnight", () => {
  const met = today(day(28, 3), settings(), at(28, 17))
  assert.deepEqual([met.done, met.due, met.next], [3, false, null])
  const off = today([], settings({ days: Array(7).fill(null) }), at(28, 17))
  assert.deepEqual([off.game, off.due, off.next], [null, false, null])
  assert.equal(today(day(28, 3), settings(), at(29, 0, 1)).done, 0)
})
