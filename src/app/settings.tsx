import { Minus, Plus } from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"
import type { PageProps } from "@/app/app"
import { Page } from "@/app/page"
import { Segmented } from "@/components/segmented"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  clearRounds,
  onChange,
  quit,
  setStartWithWindows,
  setWidgetHidden,
  startsWithWindows,
  widgetHidden,
} from "@/lib/native"
import { MAX_GOAL, type Theme } from "@/lib/plan"
import { plural } from "@/lib/stats"

const THEMES: { value: Theme; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

export function Settings({ rounds, settings, change }: PageProps) {
  const [hidden, setHidden] = useState<boolean>()
  const [starts, setStarts] = useState<boolean>()
  const [problem, setProblem] = useState("")
  const [sure, setSure] = useState(false)

  useEffect(() => {
    const read = () => void widgetHidden().then(setHidden)
    read()
    void startsWithWindows().then(setStarts, () => setStarts(false))
    return onChange("widget-changed", read)
  }, [])

  // The first click asks, the second one clears.
  useEffect(() => {
    if (!sure) return
    const timer = setTimeout(() => setSure(false), 3000)
    return () => clearTimeout(timer)
  }, [sure])

  const attempt = (work: Promise<void>, failed: string) =>
    work.then(
      () => setProblem(""),
      (error) => setProblem(`${failed}: ${error}`),
    )
  const setStart = async (on: boolean) => {
    setStarts(on)
    await attempt(setStartWithWindows(on), "Windows did not allow this")
    setStarts(await startsWithWindows())
  }
  const reset = () => {
    if (sure) void attempt(clearRounds(), "Your rounds could not be deleted")
    setSure(!sure)
  }

  return (
    <Page title="Settings">
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className="card">
          <Row name="Daily goal">
            <Stepper value={settings.goal} max={MAX_GOAL} onChange={(goal) => change({ goal })} text={plural(settings.goal, "round")} />
          </Row>
          <Row name="Look">
            <Segmented label="Look" value={settings.theme} options={THEMES} onChange={(theme) => change({ theme })} />
          </Row>
          <Row name="Widget on the desktop">
            <Switch
              aria-label="Widget on the desktop"
              checked={hidden === false}
              disabled={hidden === undefined}
              onCheckedChange={(on) => void attempt(setWidgetHidden(!on), "The widget could not be changed")}
              className="data-checked:bg-good"
            />
          </Row>
          <Row name="Start with Windows">
            <Switch
              aria-label="Start with Windows"
              checked={starts === true}
              disabled={starts === undefined}
              onCheckedChange={(on) => void setStart(on)}
              className="data-checked:bg-good"
            />
          </Row>
        </div>
        <div className="card">
          <Row name="Saved rounds">
            <span className="text-muted-foreground">{rounds.length}</span>
            {rounds.length > 0 && (
              <Button variant={sure ? "destructive" : "secondary"} onClick={reset} className="w-19 rounded-full">
                {sure ? "Reset?" : "Reset"}
              </Button>
            )}
          </Row>
          <Row name="Dials">
            <Button variant="secondary" onClick={() => void quit()} className="w-19 rounded-full">
              Quit
            </Button>
          </Row>
        </div>
        {problem && (
          <p role="alert" className="px-5 font-medium text-destructive">
            {problem}
          </p>
        )}
      </div>
    </Page>
  )
}

function Row({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex h-14 items-center justify-between border-b px-5 last:border-0">
      <span className="font-medium">{name}</span>
      <div className="flex items-center gap-3.5">{children}</div>
    </div>
  )
}

function Stepper({ value, max, text, onChange }: { value: number; max: number; text: string; onChange: (value: number) => void }) {
  return (
    <>
      <Button variant="secondary" size="icon" aria-label="Fewer" disabled={value <= 1} onClick={() => onChange(value - 1)} className="rounded-full">
        <Minus />
      </Button>
      <span className="w-18 text-center font-medium">{text}</span>
      <Button variant="secondary" size="icon" aria-label="More" disabled={value >= max} onClick={() => onChange(value + 1)} className="rounded-full">
        <Plus />
      </Button>
    </>
  )
}
