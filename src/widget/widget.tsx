import { AppWindow, EyeOff, Flame, LogOut } from "lucide-react"
import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react"
import { Backdrop } from "@/components/backdrop"
import { GoalRing } from "@/components/goal-ring"
import { RestingDial } from "@/components/resting-dial"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import { onPosition, openApp, quit, rememberPlace, setToday, setWidgetHidden, startDragging } from "@/lib/native"
import { streak, today } from "@/lib/plan"
import { useNow, useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { plural } from "@/lib/stats"
import { timeText } from "@/lib/words"

/** Moving the mouse further than this while it is down drags the widget instead of opening Dials. */
const DRAG = 4

export function Widget() {
  const rounds = useRounds()
  const [settings] = useSettings()
  const now = useNow()
  const [ready, setReady] = useState(false)
  const [menu, setMenu] = useState(false)
  const pressed = useRef<{ x: number; y: number } | null>(null)
  useTheme(settings?.theme)

  const day = useMemo(() => rounds && settings && today(rounds, settings, now), [rounds, settings, now])
  const inARow = useMemo(() => (rounds && settings ? streak(rounds, settings, now).current : 0), [rounds, settings, now])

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
    return () => {
      clearTimeout(settling)
      stop()
    }
  }, [])

  // A click anywhere else on the desktop closes the menu too.
  useEffect(() => {
    const close = () => setMenu(false)
    addEventListener("blur", close)
    return () => removeEventListener("blur", close)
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
    if (pressed.current) void openApp()
    pressed.current = null
  }

  return (
    <ContextMenu open={menu} onOpenChange={setMenu}>
      <ContextMenuTrigger
        render={
          <button
            type="button"
            aria-label="Open Dials"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onKeyDown={(event) => event.key === "Enter" && void openApp()}
            className="absolute inset-px overflow-hidden rounded-[45px] outline-none"
          />
        }
      >
        <Backdrop blur={10} onReady={() => setReady(true)} />
        <span className="absolute inset-0 rounded-[inherit] bg-(--tint) glass-edge" />
        {day && (
          <RestingDial level={25} sleepWhenCovered className="m-3.5">
            <GoalRing done={day.done} goal={day.goal} width={7}>
              <span className="grid justify-items-center gap-0.5 leading-none">
                <span className="flex h-4 items-center gap-1 text-[13px] font-medium" aria-label={plural(inARow, "day") + " in a row"}>
                  <Flame className="size-3.5" />
                  {inARow}
                </span>
                <span className="text-[27px] font-semibold tracking-tight">
                  {day.done}/{day.goal}
                </span>
                <span className="h-4 text-[13px] leading-4 font-medium">
                  {day.due ? <span className="font-semibold text-mark">Play now</span> : day.next && timeText(day.next)}
                </span>
              </span>
            </GoalRing>
          </RestingDial>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-40 rounded-xl backdrop-blur-xl">
        <ContextMenuItem onClick={() => void openApp()}>
          <AppWindow />
          Open Dials
        </ContextMenuItem>
        <ContextMenuItem onClick={() => void setWidgetHidden(true)}>
          <EyeOff />
          Hide widget
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => void quit()}>
          <LogOut />
          Quit Dials
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
