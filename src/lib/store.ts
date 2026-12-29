// What both windows share: rounds and settings, kept in step through the Windows side.

import { useEffect, useState } from "react"
import type { Round } from "./games.ts"
import { loadRounds, loadSettings, onChange, saveSettings } from "./native.ts"
import { DEFAULTS, type Settings } from "./plan.ts"

/** Loads something now and again on every change. Undefined until it is there. */
function useShared<T>(load: () => Promise<T>, change: Parameters<typeof onChange>[0], fallback: T) {
  const [value, setValue] = useState<T>()
  useEffect(() => {
    let latest = 0
    const refresh = () => {
      const mine = ++latest
      load()
        .catch((error) => {
          console.error(error)
          return fallback
        })
        .then((loaded) => mine === latest && setValue(loaded))
    }
    refresh()
    return onChange(change, refresh)
  }, [load, change, fallback])
  return [value, setValue] as const
}

const NO_ROUNDS: Round[] = []
export const useRounds = (): Round[] | undefined => useShared(loadRounds, "rounds-changed", NO_ROUNDS)[0]

export function useSettings() {
  const [settings, setSettings] = useShared(loadSettings, "settings-changed", DEFAULTS)
  const change = (part: Partial<Settings>) => {
    const after = { ...DEFAULTS, ...settings, ...part }
    setSettings(after)
    void saveSettings(after)
  }
  return [settings, change] as const
}

/** The time, brought up to date often enough for set times and midnight. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
