import { useEffect, useRef } from "react"
import type { Round } from "@/lib/games"
import { attention, onChange, remind } from "@/lib/native"
import { isPaused, reminderDue, type Settings } from "@/lib/plan"

const LOOK_EVERY = 10_000
/** A longer break between two looks means the computer slept. Hidden pages are slowed to one look a minute. */
const SLEPT = 150_000
const LATER = 10 * 60_000

/** Asks for a round at the chosen times. The clock starts when the computer is opened, and again after each round. */
export function useReminder(rounds: Round[] | undefined, settings: Settings | undefined): void {
  const since = useRef(Date.now())
  /** When to come back after "Later", or 0. */
  const again = useRef(0)
  const now = useRef({ rounds, settings })
  now.current = { rounds, settings }

  const every = settings?.every
  useEffect(() => {
    since.current = Date.now()
  }, [every])

  // A round makes "Later" pointless.
  const last = rounds?.at(-1)?.at ?? 0
  useEffect(() => {
    again.current = 0
  }, [last])
  useEffect(() => onChange("remind-later", () => (again.current = Date.now() + LATER)), [])

  useEffect(() => {
    let looked = Date.now()
    const look = async () => {
      const { rounds, settings } = now.current
      const time = Date.now()
      const state = time - looked > SLEPT ? "away" : await attention()
      looked = time
      if (state === "away") {
        since.current = time
        again.current = 0
      }
      if (state !== "here" || !rounds || !settings) return
      const due = reminderDue(settings, Math.max(since.current, rounds.at(-1)?.at ?? 0), new Date(time))
      const asked = again.current > 0 && time >= again.current && !isPaused(settings, new Date(time))
      if (!due && !asked) return
      since.current = time
      again.current = 0
      await remind()
    }
    const timer = setInterval(() => void look().catch(console.error), LOOK_EVERY)
    return () => clearInterval(timer)
  }, [])

  // Lets the test script move the clock ahead. Left out of the built app.
  if (import.meta.env.DEV) {
    const wait = (ms: number) => {
      since.current -= ms
      if (again.current) again.current -= ms
    }
    Object.assign(window, { test: { wait, again: () => again.current && again.current - Date.now() } })
  }
}
