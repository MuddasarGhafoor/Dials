// The weekly report: one week next to the one before it.

import { LEVELS, type Level, type Round } from "./game.ts"
import { addDays, metGoal, roundsByDay } from "./plan.ts"
import { average, best, pace, paceByDayPart } from "./stats.ts"

/** The Monday the week of a day starts with. */
export const weekStart = (day: Date): Date => addDays(day, -((day.getDay() + 6) % 7))

export interface Pair<T> {
  now: T
  before: T
}

export interface Report {
  start: Date
  rounds: Pair<number>
  cleared: Pair<number>
  /** Days that met the daily goal. */
  goalDays: Pair<number>
  /** Rounds on each day, Monday first. */
  days: Pair<number>[]
  /** Only the levels played in either week, since their paces do not compare with each other. */
  levels: { level: Level; best: Pair<Round | undefined>; pace: Pair<number> }[]
  /** Pace by part of the day, for the level played most this week. */
  parts: { level: Level; pace: ReturnType<typeof paceByDayPart> } | null
}

export function report(rounds: Round[], start: Date): Report {
  const on = roundsByDay(rounds)
  const week = (from: Date) => Array.from({ length: 7 }, (_, day) => on(addDays(from, day)))
  const [now, before] = [week(start), week(addDays(start, -7))]
  const pair = <T>(value: (days: Round[][]) => T): Pair<T> => ({ now: value(now), before: value(before) })
  const at = (days: Round[][], level: Level) => days.flat().filter((round) => round.level === level)

  const played = LEVELS.map((level) => at(now, level))
  const most = played.reduce((top, rounds) => (rounds.length > top.length ? rounds : top))
  return {
    start,
    rounds: pair((days) => days.flat().length),
    cleared: pair((days) => days.flat().filter((round) => round.cleared).length),
    goalDays: pair((days) => days.filter(metGoal).length),
    days: now.map((day, index) => ({ now: day.length, before: before[index]!.length })),
    levels: LEVELS.map((level) => ({
      level,
      best: pair((days) => best(at(days, level))),
      pace: pair((days) => average(at(days, level).map(pace))),
    })).filter(({ best }) => best.now || best.before),
    parts: most.length ? { level: most[0]!.level as Level, pace: paceByDayPart(most) } : null,
  }
}
