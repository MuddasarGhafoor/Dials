import { CalendarClock, ChartColumn, House, List, Settings as Gear } from "lucide-react"
import { type PointerEvent, useCallback, useState } from "react"
import { Play } from "@/app/play"
import { Report } from "@/app/report"
import { Rounds } from "@/app/rounds"
import { Settings } from "@/app/settings"
import { Times } from "@/app/times"
import { Today } from "@/app/today"
import { WindowButtons } from "@/app/window-buttons"
import { Backdrop } from "@/components/backdrop"
import type { Level, Round } from "@/lib/game"
import { showWindow, startDragging } from "@/lib/native"
import type { Settings as SettingsType } from "@/lib/plan"
import { useNow, useRounds, useSettings } from "@/lib/store"
import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

/** What every page gets. */
export interface PageProps {
  rounds: Round[]
  settings: SettingsType
  now: Date
  change: (part: Partial<SettingsType>) => void
  play: (level: Level) => void
}

const PAGES = [
  { name: "Today", icon: House, page: Today },
  { name: "Rounds", icon: List, page: Rounds },
  { name: "Weekly report", icon: ChartColumn, page: Report },
  { name: "Times", icon: CalendarClock, page: Times },
  { name: "Settings", icon: Gear, page: Settings },
] as const

/** Empty glass moves the window, like the top of any window on a Mac. */
function drag(event: PointerEvent) {
  const target = event.target as HTMLElement
  if (event.button === 0 && target.closest("[data-drag]") && !target.closest("button, canvas, [role=tablist], [role=combobox]")) {
    void startDragging()
  }
}

export function App() {
  const rounds = useRounds()
  const [settings, change] = useSettings()
  const now = useNow()
  const [open, setOpen] = useState(0)
  const [playing, setPlaying] = useState(false)
  useTheme(settings?.theme)

  const show = useCallback(() => void showWindow(), [])
  const play = (level: Level) => {
    if (level !== settings?.level) change({ level })
    setPlaying(true)
  }
  const Page = PAGES[open]!.page

  return (
    <div
      onPointerDown={drag}
      className="absolute inset-6 isolate flex overflow-hidden rounded-[26px] shadow-[0_8px_20px_rgb(0_0_0/28%)] print:static print:block print:overflow-visible print:rounded-none print:shadow-none"
    >
      <Backdrop blur={26} onReady={show} />
      <div className="absolute inset-0 -z-0 rounded-[inherit] bg-(--tint) glass-edge print:hidden" />
      {rounds && settings && playing && (
        <Play level={settings.level} goal={settings.goal} rounds={rounds} change={change} close={() => setPlaying(false)} />
      )}
      {rounds && settings && !playing && (
        <>
          <nav data-drag className="relative m-2.5 mr-0 flex w-50 shrink-0 flex-col gap-0.5 rounded-2xl p-2.5 panel print:hidden">
            <WindowButtons className="mb-3.5 p-1.5" />
            {PAGES.map(({ name, icon: Icon }, index) => (
              <button
                key={name}
                type="button"
                onClick={() => setOpen(index)}
                aria-current={index === open ? "page" : undefined}
                className={cn(
                  "flex h-8.5 items-center gap-2.5 rounded-full px-3 text-left font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  index === open ? "bg-primary text-primary-foreground" : "hover:bg-secondary [&_svg]:text-mark",
                )}
              >
                <Icon className="size-4.5" />
                {name}
              </button>
            ))}
          </nav>
          <main key={open} className="relative min-w-0 flex-1 animate-in duration-200 fade-in-0 print:block">
            <Page rounds={rounds} settings={settings} now={now} change={change} play={play} />
          </main>
        </>
      )}
    </div>
  )
}
