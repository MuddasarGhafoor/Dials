import { Menu } from "@tauri-apps/api/menu"
import { type PointerEvent, useEffect, useMemo, useRef, useState } from "react"
import { Backdrop } from "@/components/backdrop"
import { GoalRing } from "@/components/goal-ring"
import { alike, type Game, GAME_LIST, GAMES, levelOf, type Round } from "@/lib/games"
import { onPosition, openApp, openPlay, quit, rememberPlace, setToday, setWidgetHidden, startDragging } from "@/lib/native"
import { dailyOpen, dayKey, isPaused, nextGame, type Settings, today } from "@/lib/plan"
import { range } from "@/lib/rules/rings"
import { best, brief } from "@/lib/stats"
import { useNow, useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { useReminder } from "@/widget/reminder"

/** Moving the mouse further than this while it is down drags the widget instead of starting a round. */
const DRAG = 4

const BY_NAME = GAME_LIST.toSorted((one, other) => GAMES[one].name.localeCompare(GAMES[other].name))

let menuOpen = false

/**
 * A menu of Windows itself, since the widget is too small to hold one.
 * Never a second one: Tauri locks its menus while one is open, so making another would stop Dials for good.
 */
async function openMenu(next: Game, paused: boolean, pause: (paused: boolean) => void) {
  if (menuOpen) return
  menuOpen = true
  try {
    await showMenu(next, paused, pause)
  } finally {
    menuOpen = false
  }
}

async function showMenu(next: Game, paused: boolean, pause: (paused: boolean) => void) {
  const menu = await Menu.new({
    items: [
      { text: `Play ${GAMES[next].name}`, action: () => void openPlay() },
      { text: "Play another game", items: BY_NAME.map((game) => ({ text: GAMES[game].name, action: () => void openPlay(game) })) },
      { text: "Open Dials", action: () => void openApp() },
      { item: "Separator" },
      { text: paused ? "Resume reminders" : "Pause reminders for today", action: () => pause(!paused) },
      { text: "Hide widget", action: () => void setWidgetHidden(true) },
      { text: "Quit Dials", action: () => void quit() },
    ],
  })
  // Lasts until the menu is closed.
  await menu.popup()
  await menu.close()
}

/** What there is to do or to beat, in a few letters. */
function challenge(game: Game, rounds: Round[], settings: Settings, now: Date): string {
  if (game === "rings") return range(settings.level)
  if (dailyOpen(rounds, game, now)) return "Daily puzzle"
  const top = best(alike(rounds, game, levelOf(game, settings.level)))
  return !top ? "New" : `Best ${brief(top)}`
}

/** Today's challenge on the desktop: the rounds played, and the game whose turn it is. */
export function Widget() {
  const rounds = useRounds()
  const [settings, change] = useSettings()
  const now = useNow()
  const [ready, setReady] = useState(false)
  const pressed = useRef<{ x: number; y: number } | null>(null)
  const showMenu = useRef(() => {})
  showMenu.current = () => {
    if (!rounds || !settings) return
    const pause = (paused: boolean) => change({ paused: paused ? dayKey(new Date()) : null })
    openMenu(nextGame(rounds, settings), isPaused(settings, new Date()), pause).catch(console.error)
  }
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
      showMenu.current()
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
      {day?.game && rounds && settings && (
        <span className="absolute inset-0 flex items-center gap-3 p-1.5">
          <span className="size-12 shrink-0">
            <GoalRing done={day.done} goal={day.goal} width={9}>
              <span className="text-[13px] font-semibold tracking-tight">
                {day.done}/{day.goal}
              </span>
            </GoalRing>
          </span>
          <span className="grid leading-tight">
            <span className="text-[15px] font-semibold">{GAMES[day.game].name}</span>
            <span className="text-[13px]">
              {day.due ? <span className="font-semibold text-mark">Play now</span> : challenge(day.game, rounds, settings, now)}
            </span>
          </span>
        </span>
      )}
    </button>
  )
}
