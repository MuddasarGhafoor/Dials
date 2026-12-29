import assert from "node:assert/strict"
import { test } from "node:test"
import { type Game, GAME_LIST, type Round } from "../src/lib/games.ts"
import {
  addDays,
  dailyOpen,
  dayKey,
  DEFAULTS,
  metGoal,
  nextGame,
  readSettings,
  reminderDue,
  type Settings,
  streak,
  today,
} from "../src/lib/plan.ts"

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
  const odd = { goal: 0, off: "ink", days: ["rings"], every: 7, times: "10:00", paused: 5, theme: "pink", level: 30 }
  assert.deepEqual(readSettings(odd), DEFAULTS)
  const days = [false, true, true, false, true, true, false]
  const own = settings({ goal: 5, off: ["ink"], days, paused: "2026-12-28", theme: "dark", level: 100 })
  assert.deepEqual(readSettings(JSON.parse(JSON.stringify(own))), own)
  assert.deepEqual(readSettings({ times: ["16:00", "25:00", "09:30", "16:00", 5] }).times, ["09:30", "16:00"])
  assert.equal(readSettings({ every: 0 }).every, 0, "no reminders is a choice too")
  assert.deepEqual(readSettings({ times: [] }).times, [], "no set times is a choice too")
  assert.deepEqual(readSettings({ off: ["chess", "ink"] }).off, ["ink"])
  const older = readSettings({ days: [null, "rings", "rings", "rings", "rings", "rings", null] })
  assert.deepEqual(older.days, [false, true, true, true, true, true, false], "days off of an older version stay")
})

test("the streak counts days on goal and is not broken by today", () => {
  const rounds = [...day(25, 3), ...day(26, 4), ...day(27, 3), ...day(28, 1)]
  assert.deepEqual(streak(rounds, settings(), at(28)), { current: 3, longest: 3, freeUsed: false })
  assert.deepEqual(streak([...rounds, ...day(28, 2)], settings(), at(28)), { current: 4, longest: 4, freeUsed: false })
})

test("one missed day a week is free, a second one ends the streak", () => {
  // December 21, 2026 is a Monday.
  const free = [...day(21, 3), ...day(22, 3), ...day(24, 3)]
  assert.deepEqual(streak(free, settings(), at(24)), { current: 3, longest: 3, freeUsed: true })
  assert.deepEqual(streak(free, settings(), at(25)), { current: 3, longest: 3, freeUsed: true }, "today can still be played")
  assert.deepEqual(streak(free, settings(), at(26)), { current: 0, longest: 3, freeUsed: false })
  const twoWeeks = [...free, ...day(25, 3), ...day(26, 3), ...day(27, 3), ...day(29, 3)]
  assert.equal(streak(twoWeeks, settings(), at(29)).current, 7, "every week has its own")
  const rounds = [...day(20, 3), ...day(21, 3), ...day(22, 3), ...day(24, 3), ...day(25, 2), ...day(27, 3)]
  assert.deepEqual(streak(rounds, settings(), at(28)), { current: 1, longest: 4, freeUsed: false })
  assert.deepEqual(streak([], settings(), at(28)), { current: 0, longest: 0, freeUsed: false })
})

test("a free day is not used up while there is no streak", () => {
  // Nothing on Monday to Wednesday, then a streak with one gap on Friday.
  const rounds = [...day(18, 1), ...day(24, 3), ...day(26, 3)]
  assert.deepEqual(streak(rounds, settings(), at(26)), { current: 2, longest: 2, freeUsed: true })
})

test("days off are passed over", () => {
  // December 26 and 27, 2026 are a Saturday and a Sunday.
  const weekdays = settings({ days: [false, true, true, true, true, true, false] })
  const rounds = [...day(24, 3), ...day(25, 3), ...day(28, 3)]
  assert.deepEqual(streak(rounds, weekdays, at(28)), { current: 3, longest: 3, freeUsed: false })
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
  const off = today([], settings({ days: Array(7).fill(false) }), at(28, 17))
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
  assert.equal(reminderDue(settings({ every: 60, days: Array(7).fill(false) }), opened, at(28, 12)), false, "not on a day off")
})

test("a reminder also comes at a set time, but not for one that passed before", () => {
  const twice = settings({ every: 0, times: ["10:00", "16:00"] })
  assert.equal(reminderDue(twice, at(28, 9).getTime(), at(28, 9, 59)), false)
  assert.equal(reminderDue(twice, at(28, 9).getTime(), at(28, 10, 0)), true)
  assert.equal(reminderDue(twice, at(28, 10, 0).getTime(), at(28, 15, 59)), false)
  assert.equal(reminderDue(twice, at(28, 10, 5).getTime(), at(28, 11)), false, "opened after it")
  assert.equal(reminderDue(twice, at(28, 10, 5).getTime(), at(28, 16, 1)), true)
})

test("paused reminders stay away until tomorrow", () => {
  const paused = settings({ times: ["10:00"], paused: dayKey(at(28)) })
  assert.equal(paused.paused, "2026-12-28")
  assert.equal(reminderDue(paused, at(28, 9).getTime(), at(28, 23, 59)), false)
  assert.deepEqual([today([], paused, at(28, 11)).due, today([], paused, at(28, 9)).next], [false, null])
  assert.equal(reminderDue(paused, at(28, 9).getTime(), at(29, 0, 0)), true)
})

const played = (game: Game, when: Date, daily?: string): Round => ({ ...round(when), game, daily })

test("every round brings the next game, until all had their turn", () => {
  const rounds: Round[] = []
  for (let count = 0; count < 2 * GAME_LIST.length; count++) rounds.push(played(nextGame(rounds, settings()), at(28, 9, count)))
  assert.deepEqual(rounds.map(({ game }) => game), [...GAME_LIST, ...GAME_LIST])
})

test("the next game is the one not played for the longest time, without those switched off", () => {
  const [first, second, third] = GAME_LIST as [Game, Game, Game]
  const rounds = GAME_LIST.map((game, index) => played(game, at(28, 9, index)))
  assert.equal(nextGame([...rounds, played(first, at(28, 10))], settings()), second, "a game picked by hand goes to the back")
  assert.equal(nextGame(rounds, settings({ off: [first, second] })), third)
  assert.equal(nextGame(rounds, settings({ off: [...GAME_LIST] })), first, "never none at all")
  assert.equal(today(rounds, settings(), at(28, 11)).game, first)
})

test("every puzzle has one board a day, quick games have none", () => {
  const solved = [played("path", at(28, 9), "2026-12-28"), played("stars", at(28, 9))]
  assert.equal(dailyOpen(solved, "path", at(28, 23)), false)
  assert.equal(dailyOpen(solved, "path", at(29, 0)), true)
  assert.equal(dailyOpen(solved, "stars", at(28, 23)), true, "another board does not count")
  assert.equal(dailyOpen(solved, "sweep", at(28, 23)), false)
  assert.equal(dailyOpen([played("path", at(29, 0, 1), "2026-12-28")], "path", at(29, 9)), true, "finished after midnight")
})
