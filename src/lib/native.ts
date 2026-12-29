// Everything the pages ask of the Windows side, see `src-tauri/src/main.rs`.

import { invoke } from "@tauri-apps/api/core"
import { emit, listen } from "@tauri-apps/api/event"
import { getCurrentWindow } from "@tauri-apps/api/window"
import { type Game, isGame, type Round } from "./games.ts"
import { readSettings, type Settings } from "./plan.ts"

export interface Wallpaper {
  /** The area the picture covers, in physical pixels. */
  x: number
  y: number
  width: number
  height: number
  fit: "fill" | "fit" | "stretch" | "center" | "tile"
  color: [number, number, number]
}

/** Leaves out games of a newer version. */
export const loadRounds = async () => (await invoke<Round[]>("load_rounds")).filter((round) => isGame(round.game))
export const saveRound = (round: Round) => invoke<void>("save_round", { round })
export const clearRounds = () => invoke<void>("clear_rounds")
export const loadSettings = async () => readSettings(await invoke<unknown>("load_settings"))
export const saveSettings = (settings: Settings) => invoke<void>("save_settings", { settings })

/** Puts the widget on the desktop when today has a game, and takes it away when not. */
export const setToday = (playing: boolean) => invoke<void>("set_today", { playing })
export const widgetHidden = () => invoke<boolean>("widget_hidden")
export const setWidgetHidden = (hidden: boolean) => invoke<void>("set_widget_hidden", { hidden })
export const rememberPlace = () => invoke<void>("remember_place")

export const openApp = () => invoke<void>("open_app")
/** Opens the game window with a game, or with the one whose turn it is. */
export const openPlay = (game?: Game) => invoke<void>("open_play", { game })
export const showPlay = (width: number, height: number) => invoke<void>("show_play", { width, height })

/** Shows the reminder on the taskbar once. */
export const remind = () => invoke<void>("remind")
/** Puts the reminder's window part of the way across the taskbar, with room for a bubble this wide once it is up. */
export const peek = (spot: number, bubble: number) => invoke<void>("peek", { spot, bubble })
/** Asks for the reminder again in a while. */
export const remindLater = () => emit("remind-later")
/** Whether someone is here, busy with a round or something in full screen, or away. */
export const attention = () => invoke<"here" | "busy" | "away">("attention")

export const setLarge = (large: boolean) => invoke<void>("set_large", { large })
export const quit = () => invoke<void>("quit")

export const wallpaper = () => invoke<Wallpaper>("wallpaper")
export const wallpaperPicture = () => invoke<ArrayBuffer>("wallpaper_picture")

export const startsWithWindows = () => invoke<boolean>("starts_with_windows")
export const setStartWithWindows = (on: boolean) => invoke<void>("set_start_with_windows", { on })

export const saveReport = (name: string) => invoke<string>("save_report", { name })
export const showReport = () => invoke<void>("show_report")

type Change = "rounds-changed" | "settings-changed" | "widget-changed" | "wallpaper-changed" | "play-asked" | "remind-later"

/** Runs something on every change, until the returned function is called. */
export function onChange(change: Change, run: (detail: unknown) => void): () => void {
  const listening = listen(change, ({ payload }) => run(payload))
  return () => void listening.then((stop) => stop())
}

/** Tells where this window is, in physical pixels, now and whenever it moves. */
export function onPosition(run: (position: { x: number; y: number }) => void): () => void {
  const window = getCurrentWindow()
  void window.outerPosition().then(run)
  const listening = window.onMoved(({ payload }) => run(payload))
  return () => void listening.then((stop) => stop())
}

export const startDragging = () => getCurrentWindow().startDragging()
export const showWindow = async () => {
  await getCurrentWindow().show()
  await getCurrentWindow().setFocus()
}
export const minimizeWindow = () => getCurrentWindow().minimize()
export const closeWindow = () => getCurrentWindow().close()
