// The reminder: the little dial looks over the edge of the taskbar, twice from the sides, then in the middle.
// The drawing itself is in `remind.html`, with the taskbar's edge at y = 0.

import "@/styles.css"
import "@/lib/theme"
import { GAMES } from "@/lib/games"
import { closeWindow, loadRounds, loadSettings, openPlay, peek, remindLater } from "@/lib/native"
import { nextGame } from "@/lib/plan"

interface Look {
  /** How far across the screen, from 0 to 1. */
  spot: number
  /** Comes all the way up and says what it wants. */
  risen: boolean
  seconds: number
}

const LOOKS: Look[] = [
  { spot: 0.2, risen: false, seconds: 2.3 },
  { spot: 0.8, risen: false, seconds: 2.3 },
  { spot: 0.5, risen: true, seconds: 7.8 },
]
/** Nothing is on screen for this long after each look, so the window can move. */
const GAP = 0.3
const DUCK = 0.22

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const part = (time: number, from: number, to: number) => clamp((time - from) / (to - from))
const smooth = (u: number) => u * u * (3 - 2 * u)
/** Goes a little too far and comes back. */
const pop = (u: number, over = 1.7) => 1 + (over + 1) * (u - 1) ** 3 + over * (u - 1) ** 2

const find = <T extends Element>(id: string) => document.getElementById(id) as unknown as T
const [body, face, smile] = [find<SVGGElement>("body"), find<SVGGElement>("face"), find<SVGPathElement>("smile")]
const eyes = [find<SVGGElement>("left-eye"), find<SVGGElement>("right-eye")]
const hands = [find<SVGGElement>("left-hand"), find<SVGGElement>("right-hand")]
const bubble = find<HTMLElement>("bubble")

let clicked = false

function draw({ risen, seconds }: Look, time: number) {
  const up = pop(part(time, 0.15, 0.6), 2) * (1 - smooth(part(time, seconds - DUCK, seconds)))
  const hold = pop(part(time, 0, 0.15)) * (1 - smooth(part(time, seconds - 0.05, seconds + 0.12)))
  // Left, right and back to the middle. Once up, a wiggle now and then.
  const look = risen
    ? Math.sin(part(time, 3.2, 4.4) * Math.PI * 2) * 5
    : smooth(part(time, 0.7, 0.85)) * -6 + smooth(part(time, 1.3, 1.5)) * 12 - smooth(part(time, 1.85, 2)) * 6
  const hop = risen ? part(time, 0.9, 1.24) : 0
  const lift = 36 * hop * (1 - hop)
  const blink = ((time + 1) % 2.7) / 0.16
  const open = blink < 1 ? Math.max(0.12, Math.abs(1 - 2 * blink)) : 1

  body.setAttribute("transform", `translate(0 ${24 - (risen ? 36 : 23) * up - lift}) rotate(${look * 1.1})`)
  face.setAttribute("transform", `translate(${look} ${risen ? 0 : -6})`)
  smile.setAttribute("opacity", risen ? "1" : "0")
  for (const eye of eyes) eye.setAttribute("transform", `scale(1 ${open})`)
  for (const hand of hands) hand.setAttribute("transform", `scale(${Math.max(0, hold)})`)
  const said = risen ? pop(part(time, 1.1, 1.5)) * (1 - smooth(part(time, seconds - 0.35, seconds - 0.15))) : 0
  bubble.style.transform = `translate(-50%, ${-lift}px) scale(${Math.max(0, said)})`
}

/** Plays one look. A click lets the dial duck at once. */
const play = (look: Look) =>
  new Promise<void>((done) => {
    let time = 0
    let last = performance.now()
    const frame = () => {
      const now = performance.now()
      time += Math.min(now - last, 50) / 1000
      last = now
      if (clicked) time = Math.max(time, look.seconds - DUCK)
      draw(look, time)
      if (time < look.seconds + GAP) requestAnimationFrame(frame)
      else done()
    }
    frame()
  })

addEventListener("contextmenu", (event) => event.preventDefault())
addEventListener("pointerdown", (event) => {
  if (clicked || event.button !== 0) return
  clicked = true
  void ((event.target as Element).closest("#later") ? remindLater() : openPlay())
})

try {
  const [settings, rounds] = await Promise.all([loadSettings(), loadRounds(), document.fonts.load('600 14px "Inter Variable"')])
  bubble.firstElementChild!.textContent = `Time for ${GAMES[nextGame(rounds, settings)].name}`
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
  for (const look of calm ? LOOKS.slice(-1) : LOOKS) {
    if (clicked) break
    draw(look, 0)
    await peek(look.spot, look.risen ? bubble.offsetWidth : 0)
    await play(look)
  }
} finally {
  // Also after an error, or no later reminder could show.
  void closeWindow()
}
