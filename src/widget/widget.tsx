import { Menu } from "@tauri-apps/api/menu"
import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react"
import { Backdrop } from "@/components/backdrop"
import { GoalRing } from "@/components/goal-ring"
import { range } from "@/lib/game"
import { onPosition, openApp, openPlay, quit, rememberPlace, setToday, setWidgetHidden, startDragging } from "@/lib/native"
import { GAMES, today } from "@/lib/plan"
import { useNow, useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { useReminder } from "@/widget/reminder"

/** Moving the mouse further than this while it is down drags the widget instead of starting a round. */
const DRAG = 4

/** A menu of Windows itself, since the widget is too small to hold one. */
async function openMenu() {
  const menu = await Menu.new({
    items: [
      { text: "Play", action: () => void openPlay() },
      { text: "Open Dials", action: () => void openApp() },
      { item: "Separator" },
      { text: "Hide widget", action: () => void setWidgetHidden(true) },
      { text: "Quit Dials", action: () => void quit() },
    ],
  })
  await menu.popup()
}

/** Today's challenge on the desktop: the rounds played, the game and its numbers. */
export function Widget() {
  const rounds = useRounds()
  const [settings] = useSettings()
  const now = useNow()
  const [ready, setReady] = useState(false)
  const pressed = useRef<{ x: number; y: number } | null>(null)
  useTheme(settings?.theme)
  useReminder(rounds, settings)

  const day = useMemo(() => rounds && settings && today(rounds, settings, now), [rounds, settings, now])

  // Shown only once it has everything to show.
  const playing = day && ready ? day.game !== null : undefined
  useEffect(() => {
    if (playing !== undefined) void setToday(playing)
  }, [playing])

  useEffect(() => {
    let settling = 0
    const stop = onPosition(() => {
      clearTimeout(settling)
      settling = window.setTimeout(() => void rememberPlace(), 500)
    })
    const menu = (event: MouseEvent) => {
      event.preventDefault()
      void openMenu()
    }
    addEventListener("contextmenu", menu)
    return () => {
      clearTimeout(settling)
      stop()
      removeEventListener("contextmenu", menu)
    }
  }, [])

  const down = (event: PointerEvent) => {
    pressed.current = event.button === 0 ? { x: event.screenX, y: event.screenY } : null
  }
  const move = (event: PointerEvent) => {
    const from = pressed.current
    if (!from || Math.hypot(event.screenX - from.x, event.screenY - from.y) < DRAG) return
    pressed.current = null
    void startDragging()
  }
  const up = () => {
    if (pressed.current) void openPlay()
    pressed.current = null
  }

  return (
    <button
      type="button"
      aria-label="Play"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onKeyDown={(event) => event.key === "Enter" && void openPlay()}
      className="absolute inset-px overflow-hidden rounded-full text-left outline-none"
    >
      <Backdrop blur={10} onReady={() => setReady(true)} />
      <span className="absolute inset-0 rounded-[inherit] bg-(--tint) glass-edge" />
      {day?.game && settings && (
        <span className="absolute inset-0 flex items-center gap-3 p-1.5">
          <span className="size-12 shrink-0">
            <GoalRing done={day.done} goal={day.goal} width={9}>
              <span className="text-[13px] font-semibold tracking-tight">
                {day.done}/{day.goal}
              </span>
            </GoalRing>
          </span>
          <span className="grid leading-tight">
            <span className="text-[15px] font-semibold">{GAMES[day.game]}</span>
            {day.due ? <span className="font-semibold text-mark">Play now</span> : <span>{range(settings.level)}</span>}
          </span>
        </span>
      )}
    </button>
  )
}
