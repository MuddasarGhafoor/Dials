import assert from "node:assert/strict"
import { test } from "node:test"
import type { Round } from "../src/lib/game.ts"
import { addDays, DEFAULTS, metGoal, readSettings, reminderDue, type Settings, streak, today } from "../src/lib/plan.ts"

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
  assert.deepEqual(readSettings({ goal: 0, days: ["rings"], every: 7, times: "10:00", theme: "pink", level: 30 }), DEFAULTS)
  const own = settings({ goal: 5, days: [null, "rings", "rings", null, "rings", "rings", null], theme: "dark", level: 100 })
  assert.deepEqual(readSettings(JSON.parse(JSON.stringify(own))), own)
  assert.deepEqual(readSettings({ times: ["16:00", "25:00", "09:30", "16:00", 5] }).times, ["09:30", "16:00"])
  assert.equal(readSettings({ every: 0 }).every, 0, "no reminders is a choice too")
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

test("a reminder comes once its time has passed since the last one", () => {
  const hourly = settings({ every: 60 })
  const opened = at(28, 9, 10).getTime()
  assert.equal(reminderDue(hourly, opened, at(28, 10, 9)), false)
  assert.equal(reminderDue(hourly, opened, at(28, 10, 10)), true)
  assert.equal(reminderDue(hourly, at(28, 10, 10).getTime(), at(28, 10, 11)), false, "not twice")
  assert.equal(reminderDue(settings({ every: 15 }), opened, at(28, 9, 25)), true)
  assert.equal(reminderDue(settings({ every: 0 }), opened, at(28, 23)), false)
  assert.equal(reminderDue(settings({ every: 60, days: Array(7).fill(null) }), opened, at(28, 12)), false, "not on a day off")
})

test("a reminder also comes at a set time, but not for one that passed before", () => {
  const twice = settings({ every: 0, times: ["10:00", "16:00"] })
  assert.equal(reminderDue(twice, at(28, 9).getTime(), at(28, 9, 59)), false)
  assert.equal(reminderDue(twice, at(28, 9).getTime(), at(28, 10, 0)), true)
  assert.equal(reminderDue(twice, at(28, 10, 0).getTime(), at(28, 15, 59)), false)
  assert.equal(reminderDue(twice, at(28, 10, 5).getTime(), at(28, 11)), false, "opened after it")
  assert.equal(reminderDue(twice, at(28, 10, 5).getTime(), at(28, 16, 1)), true)
})
