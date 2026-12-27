import { X } from "lucide-react"
import { type PointerEvent, useCallback, useEffect, useState } from "react"
import { Backdrop } from "@/components/backdrop"
import { Button } from "@/components/ui/button"
import { windowSide } from "@/lib/game"
import { closeWindow, openApp, showPlay, startDragging } from "@/lib/native"
import { useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { Rings } from "@/play/rings"

/** The empty border around the glass, which its shadow needs. */
const BORDER = 24

/** The game in the middle of the screen: one round, then its result in the same window. */
export function PlayWindow() {
  const rounds = useRounds()
  const [settings, change] = useSettings()
  const [ready, setReady] = useState(false)
  const [open, setOpen] = useState(false)
  useTheme(settings?.theme)

  const level = settings?.level
  useEffect(() => {
    if (ready && level) void showPlay(windowSide(level) + 2 * BORDER).then(() => setOpen(true))
  }, [ready, level])

  useEffect(() => {
    const leave = (event: KeyboardEvent) => event.key === "Escape" && void closeWindow()
    addEventListener("keydown", leave)
    return () => removeEventListener("keydown", leave)
  }, [])

  const drag = (event: PointerEvent) => {
    if (event.button === 0 && !(event.target as HTMLElement).closest("button, canvas")) void startDragging()
  }

  return (
    <div
      onPointerDown={drag}
      style={{ inset: BORDER }}
      className="absolute isolate overflow-hidden rounded-[30px] shadow-[0_8px_20px_rgb(0_0_0/28%)]"
    >
      <Backdrop blur={26} onReady={useCallback(() => setReady(true), [])} />
      <div className="absolute inset-0 rounded-[inherit] bg-(--tint) glass-edge" />
      {open && rounds && settings && (
        <Rings
          level={settings.level}
          goal={settings.goal}
          rounds={rounds}
          change={change}
          openReport={() => void openApp().then(closeWindow)}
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
