import { useEffect, useRef } from "react"
import type { Round } from "@/lib/game"
import { attention, remind } from "@/lib/native"
import { reminderDue, type Settings } from "@/lib/plan"

const LOOK_EVERY = 10_000
/** A longer break between two looks means the computer slept. Hidden pages are slowed to one look a minute. */
const SLEPT = 150_000

/** Asks for a round at the chosen times. The clock starts when the computer is opened, and again after each round. */
export function useReminder(rounds: Round[] | undefined, settings: Settings | undefined): void {
  const since = useRef(Date.now())
  const now = useRef({ rounds, settings })
  now.current = { rounds, settings }

  const every = settings?.every
  useEffect(() => {
    since.current = Date.now()
  }, [every])

  useEffect(() => {
    let looked = Date.now()
    const look = async () => {
      const { rounds, settings } = now.current
      const time = Date.now()
      const state = time - looked > SLEPT ? "away" : await attention()
      looked = time
      if (state === "away") since.current = time
      if (state !== "here" || !rounds || !settings) return
      if (!reminderDue(settings, Math.max(since.current, rounds.at(-1)?.at ?? 0), new Date(time))) return
      since.current = time
      await remind()
    }
    const timer = setInterval(() => void look().catch(console.error), LOOK_EVERY)
    return () => clearInterval(timer)
  }, [])

  // Lets the test script move the clock ahead. Left out of the built app.
  if (import.meta.env.DEV) Object.assign(window, { test: { wait: (ms: number) => (since.current -= ms) } })
}
