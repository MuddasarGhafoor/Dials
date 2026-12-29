// The weekly report: one week next to the one before it.

import { alike, type Game, GAME_LIST, type Round } from "./games.ts"
import { addDays, metGoal, roundsByDay } from "./plan.ts"
import { best, byDayPart } from "./stats.ts"

export interface Pair<T> {
  now: T
  before: T
}

export interface Report {
  start: Date
  rounds: Pair<number>
  minutes: Pair<number>
  /** Days that met the daily goal. */
  goalDays: Pair<number>
  /** Rounds on each day, Monday first. */
  days: Pair<number>[]
  /** Only the games played in either week. Rings are compared at the level played most. */
  games: { game: Game; level: number; rounds: Pair<number>; best: Pair<Round | undefined> }[]
  /** How this week's rounds went by part of the day, see `byDayPart`. */
  parts: ReturnType<typeof byDayPart> | null
}

export function report(rounds: Round[], start: Date): Report {
  const on = roundsByDay(rounds)
  const week = (from: Date) => Array.from({ length: 7 }, (_, day) => on(addDays(from, day)))
  const [now, before] = [week(start), week(addDays(start, -7))]
  const pair = <T>(value: (days: Round[][]) => T): Pair<T> => ({ now: value(now), before: value(before) })
  const end = addDays(start, 7).getTime()

  return {
    start,
    rounds: pair((days) => days.flat().length),
    minutes: pair((days) => Math.round(days.flat().reduce((sum, round) => sum + round.ms, 0) / 60_000)),
    goalDays: pair((days) => days.filter(metGoal).length),
    days: now.map((day, index) => ({ now: day.length, before: before[index]!.length })),
    games: GAME_LIST.flatMap((game) => {
      const played = [...now, ...before].flat().filter((round) => round.game === game)
      if (!played.length) return []
      const levels = Map.groupBy(played, (round) => round.level)
      const [level] = [...levels].reduce((top, one) => (one[1].length > top[1].length ? one : top))
      return {
        game,
        level,
        rounds: pair((days) => days.flat().filter((round) => round.game === game).length),
        best: pair((days) => best(alike(days.flat(), game, level))),
      }
    }),
    parts: now.flat().length ? byDayPart(now.flat(), rounds.filter((round) => round.at < end)) : null,
  }
}
