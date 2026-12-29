import { Volume2, VolumeX, X } from "lucide-react"
import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react"
import { Backdrop } from "@/components/backdrop"
import { Button } from "@/components/ui/button"
import { type Game, GAMES, isGame } from "@/lib/games"
import { closeWindow, onChange, openApp, showPlay, startDragging } from "@/lib/native"
import { dailyOpen, dayKey, nextGame } from "@/lib/plan"
import { seeded } from "@/lib/rules/luck"
import { type Level, windowWidth } from "@/lib/rules/rings"
import { useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { Round, type Turn } from "@/play/round"
import { setSound, wakeSound } from "@/play/sound"

/** The empty border around the glass, which its shadow needs. */
const BORDER = 24
/** Every game but the rings has the same size. */
const WIDTH = 500
/** The picture is square, so the window is this much higher than wide for the row above it. */
const HEAD = 34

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
      again: last?.game === chosen && !level,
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

  const width = turn && (turn.game === "rings" ? windowWidth(turn.level) : WIDTH)
  useEffect(() => {
    if (ready && width) void showPlay(width + 2 * BORDER, width + HEAD + 2 * BORDER).then(() => setOpen(true))
  }, [ready, width])

  const sound = settings?.sound
  useEffect(() => {
    if (sound === undefined) return
    setSound(sound)
    addEventListener("pointerdown", wakeSound)
    addEventListener("keydown", wakeSound)
    return () => {
      removeEventListener("pointerdown", wakeSound)
      removeEventListener("keydown", wakeSound)
    }
  }, [sound])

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
        <div className="absolute inset-0 flex flex-col px-2.5 pb-2.5">
          <header className="flex h-11 shrink-0 items-center gap-2 pr-0.5 pl-2.5">
            <span className="text-base font-semibold">{GAMES[turn.game].name}</span>
            {turn.daily && <span className="rounded-full bg-primary px-2.5 py-0.5 text-[13px] font-medium text-primary-foreground">Daily puzzle</span>}
            <span className="flex-1" />
            <Button
              variant="secondary"
              onClick={() => change({ sound: !settings.sound })}
              className="size-7.5 rounded-full"
              title={settings.sound ? "Sound off" : "Sound on"}
              aria-label="Sound"
              aria-pressed={settings.sound}
            >
              {settings.sound ? <Volume2 /> : <VolumeX />}
            </Button>
            <Button variant="secondary" onClick={() => void closeWindow()} className="size-7.5 rounded-full" title="Close" aria-label="Close">
              <X />
            </Button>
          </header>
          <div className="grid min-h-0 flex-1 place-items-center [container-type:size]">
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
          </div>
        </div>
      )}
    </div>
  )
}
