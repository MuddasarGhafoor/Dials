// What the saved rounds add up to. Nothing here touches the page.

import type { Round } from "./game.ts"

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

export function paceByDayPart(rounds: Round[]): { rounds: number; pace: number }[] {
  return DAY_PARTS.map((_, index) => {
    const paces = rounds.filter((round) => dayPart(new Date(round.at).getHours()) === index).map(pace)
    return { rounds: paces.length, pace: average(paces) }
  })
}

/** 48.2 s, or 1:12.4 from a minute up. */
export function clock(ms: number): string {
  const tenths = Math.round(ms / 100)
  const minutes = Math.floor(tenths / 600)
  const seconds = ((tenths % 600) / 10).toFixed(1)
  return minutes ? `${minutes}:${seconds.padStart(4, "0")}` : `${seconds} s`
}

export const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`
