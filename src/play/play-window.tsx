import { X } from "lucide-react"
import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react"
import { Backdrop } from "@/components/backdrop"
import { Button } from "@/components/ui/button"
import { type Game, isGame } from "@/lib/games"
import { closeWindow, onChange, openApp, showPlay, startDragging } from "@/lib/native"
import { dailyOpen, dayKey, nextGame } from "@/lib/plan"
import { seeded } from "@/lib/rules/luck"
import { type Level, windowSide } from "@/lib/rules/rings"
import { useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { Round, type Turn } from "@/play/round"

/** The empty border around the glass, which its shadow needs. */
const BORDER = 24
/** Every game but the rings has the same size. */
const SIDE = 500

const asked = new URLSearchParams(location.search).get("game")

/** The game in the middle of the screen: one round, then its result in the same window. */
export function PlayWindow() {
  const rounds = useRounds()
  const [settings, change] = useSettings()
  const [turn, setTurn] = useState<Turn>()
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false)
  const busy = useRef(false)
  const onBusy = useCallback((now: boolean) => void (busy.current = now), [])
  useTheme(settings?.theme)

  const start = (game?: Game, level?: Level) => {
    if (!rounds || !settings) return
    if (level) change({ level })
    const now = new Date()
    const chosen = game ?? nextGame(rounds, settings)
    const daily = dailyOpen(rounds, chosen, now) ? dayKey(now) : undefined
    setTurn((last) => ({
      id: (last?.id ?? 0) + 1,
      game: chosen,
      level: level ?? settings.level,
      daily,
      random: daily ? seeded(`${chosen} ${daily}`) : Math.random,
    }))
  }
  const latest = useRef(start)
  latest.current = start

  const loaded = Boolean(rounds && settings)
  useEffect(() => {
    if (loaded) latest.current(isGame(asked) ? asked : undefined)
  }, [loaded])

  // Asked for again: a game picked by hand starts at once, else the round on screen goes on.
  useEffect(
    () =>
      onChange("play-asked", (game) => {
        if (isGame(game)) latest.current(game)
        else if (!busy.current) latest.current()
      }),
    [],
  )

  const side = turn && (turn.game === "rings" ? windowSide(turn.level) : SIDE)
  useEffect(() => {
    if (ready && side) void showPlay(side + 2 * BORDER).then(() => setOpen(true))
  }, [ready, side])

  useEffect(() => {
    const leave = (event: KeyboardEvent) => event.key === "Escape" && void closeWindow()
    addEventListener("keydown", leave)
    return () => removeEventListener("keydown", leave)
  }, [])

  const drag = (event: PointerEvent) => {
    if (event.button === 0 && !(event.target as HTMLElement).closest("button, [data-game]")) void startDragging()
  }

  return (
    <div
      onPointerDown={drag}
      style={{ inset: BORDER }}
      className="absolute isolate overflow-hidden rounded-[30px] shadow-[0_8px_20px_rgb(0_0_0/28%)]"
    >
      <Backdrop blur={26} onReady={useCallback(() => setReady(true), [])} />
      <div className="absolute inset-0 rounded-[inherit] bg-(--tint) glass-edge" />
      {open && turn && rounds && settings && (
        <Round
          key={turn.id}
          turn={turn}
          rounds={rounds}
          goal={settings.goal}
          next={nextGame(rounds, settings)}
          start={start}
          openReport={() => void openApp().then(closeWindow)}
          onBusy={onBusy}
        />
      )}
      <Button
        variant="secondary"
        onClick={() => void closeWindow()}
        className="absolute top-3.5 right-3.5 size-8.5 rounded-full"
        aria-label="Close"
      >
        <X />
      </Button>
    </div>
  )
}
