// What the saved rounds add up to. Nothing here touches the page.

import { alike, type Game, GAMES, type Round } from "./games.ts"

/** Numbers found per minute, which compares cleared rounds with ones that ran out of time. */
export const pace = (round: Round): number => (round.ms > 0 ? round.found / (round.ms / 60_000) : 0)

/** A cleared round beats an uncleared one, then the faster or further one wins. */
export function isBetter(round: Round, than: Round | undefined): boolean {
  if (!than) return true
  if (round.cleared !== than.cleared) return round.cleared
  return round.cleared ? round.ms < than.ms : round.found > than.found
}

export function best(rounds: Round[]): Round | undefined {
  return rounds.reduce<Round | undefined>((top, round) => (isBetter(round, top) ? round : top), undefined)
}

export const average = (values: number[]): number =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0

export const DAY_PARTS = [
  { name: "Morning", hours: "5 am to 12 pm", from: 5 },
  { name: "Afternoon", hours: "12 pm to 5 pm", from: 12 },
  { name: "Evening", hours: "5 pm to 10 pm", from: 17 },
  { name: "Night", hours: "10 pm to 5 am", from: 22 },
] as const

/** Hours before 5 am belong to the night before. */
export function dayPart(hour: number): number {
  const index = DAY_PARTS.findLastIndex((part) => hour >= part.from)
  return index === -1 ? DAY_PARTS.length - 1 : index
}

/** How well a round went. Only comparable with rounds alike. */
const quality = (round: Round): number =>
  round.game === "rings" ? pace(round) : round.cleared ? 60_000 / Math.max(1, round.ms) : round.found

/**
 * How rounds went in each part of the day, where 100 is the average of all rounds alike.
 * That way different games can be put together.
 */
export function byDayPart(rounds: Round[], all: Round[]): { rounds: number; index: number }[] {
  const averages = new Map<string, number>()
  const index = (round: Round): number => {
    const key = `${round.game} ${round.level}`
    if (!averages.has(key)) averages.set(key, average(alike(all, round.game, round.level).map(quality)))
    return averages.get(key) ? (quality(round) / averages.get(key)!) * 100 : 100
  }
  return DAY_PARTS.map((_, part) => {
    const found = rounds.filter((round) => dayPart(new Date(round.at).getHours()) === part)
    return { rounds: found.length, index: average(found.map(index)) }
  })
}

/** 48.2 s, or 1:12.4 from a minute up. */
export function clock(ms: number): string {
  const tenths = Math.round(ms / 100)
  const minutes = Math.floor(tenths / 600)
  const seconds = ((tenths % 600) / 10).toFixed(1)
  return minutes ? `${minutes}:${seconds.padStart(4, "0")}` : `${seconds} s`
}

/** 13,480 */
export const grouped = (count: number): string => count.toLocaleString("en-US")

/** Percentages are saved in tenths. */
const percent = (tenths: number): string => (tenths === 1000 ? "100%" : `${(tenths / 10).toFixed(1)}%`)

/** What a round reached: its time once cleared, else how far it got. */
export function score({ game, cleared, ms, found, level }: Round): string {
  if (cleared) return clock(ms)
  const { unit } = GAMES[game]
  return !unit ? `${found} of ${level}` : unit === "%" ? percent(found) : plural(found, ...unit)
}

/** The same without its unit, where there is little room. */
export const brief = ({ game, cleared, ms, found }: Round): string =>
  cleared ? clock(ms) : GAMES[game].unit === "%" ? percent(found) : grouped(found)

/** What a round lacked to be the best one, if that was not much. */
export function nearMiss(round: Round, top: Round): string | undefined {
  if (round.cleared !== top.cleared) return
  const [own, highest] = round.cleared ? [top.ms, round.ms] : [round.found, top.found]
  if (own === highest) return "Same as your best"
  if (highest - own > Math.max(round.cleared ? 0 : 2, highest * 0.12)) return
  const unit = GAMES[round.game].unit
  if (round.cleared) return `Only ${clock(highest - own)} behind your best`
  const lacks = highest - own
  return `Only ${unit === "%" ? percent(lacks) : unit && unit[0] !== unit[1] ? plural(lacks, ...unit) : lacks} short of your best`
}

/** The value a game's chart shows for a round. */
export const charted = (round: Round): number =>
  round.game === "rings" ? pace(round) : round.cleared ? round.ms / 1000 : GAMES[round.game].unit === "%" ? round.found / 10 : round.found

/** That value for several rounds together, in words. */
export function averageText(game: Game, rounds: Round[]): string {
  if (!rounds.length) return "-"
  const value = average(rounds.map(charted))
  if (game === "rings") return String(Math.round(value))
  const { unit } = GAMES[game]
  return unit === "%" ? percent(value * 10) : unit ? value.toFixed(1) : clock(value * 1000)
}

export const plural = (count: number, one: string, many = `${one}s`): string => `${grouped(count)} ${count === 1 ? one : many}`
