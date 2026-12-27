import { useEffect } from "react"
import type { Theme } from "./plan.ts"

const system = matchMedia("(prefers-color-scheme: dark)")
/** Kept in the page too, so a window opens in the right look before the settings are read. */
const KEY = "theme"

const apply = (theme: string | null) =>
  document.documentElement.classList.toggle("dark", theme === "dark" || (theme !== "light" && system.matches))

apply(localStorage.getItem(KEY))

export function useTheme(theme: Theme | undefined): void {
  useEffect(() => {
    if (!theme) return
    localStorage.setItem(KEY, theme)
    const follow = () => apply(theme)
    follow()
    system.addEventListener("change", follow)
    return () => system.removeEventListener("change", follow)
  }, [theme])
}

/** Runs something whenever the page turns light or dark, until the returned function is called. */
export function onThemeChange(run: () => void): () => void {
  let dark = document.documentElement.classList.contains("dark")
  const observer = new MutationObserver(() => {
    const now = document.documentElement.classList.contains("dark")
    if (now !== dark) run()
    dark = now
  })
  observer.observe(document.documentElement, { attributeFilter: ["class"] })
  return () => observer.disconnect()
}
