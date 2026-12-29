import { type PointerEvent, useEffect, useRef, useState } from "react"
import { EDGES, isWhole, mixRings, rest, ringAt, turnRing } from "@/lib/rules/align"
import { paint } from "@/play/picture"
import { type GameProps, onBoard, Stopwatch, useFrame, useTest } from "@/play/stage"

const WIDTH = 460
const RADIANS = Math.PI / 180

/** A picture cut into rings. Turning one takes the next one inside along, the other way. */
export function Align({ phase, random, clock, finish }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const picture = useRef<HTMLCanvasElement>(null)
  const [start] = useState(() => mixRings(random))
  /** How far each ring is turned, on its way to where it comes to rest. */
  const turned = useRef(start)
  const held = useRef<{ ring: number; angle: number } | null>(null)
  const [solved, setSolved] = useState(false)
  const shown = phase === "playing" || phase === "ended"

  const draw = () => {
    const c = canvas.current!.getContext("2d")!
    const zoom = canvas.current!.width / WIDTH
    c.setTransform(zoom, 0, 0, zoom, canvas.current!.width / 2, canvas.current!.height / 2)
    c.clearRect(-WIDTH / 2, -WIDTH / 2, WIDTH, WIDTH)
    const style = getComputedStyle(canvas.current!)
    for (const [ring, edge] of EDGES.entries()) {
      c.save()
      c.beginPath()
      c.arc(0, 0, edge, 0, 2 * Math.PI)
      if (shown) {
        c.clip()
        c.rotate(turned.current[ring]! * RADIANS)
        c.drawImage(picture.current!, -WIDTH / 2, -WIDTH / 2, WIDTH, WIDTH)
      } else {
        c.fillStyle = style.getPropertyValue("--ring-a")
        c.fill()
      }
      c.restore()
      if (solved) continue
      c.beginPath()
      c.arc(0, 0, edge, 0, 2 * Math.PI)
      const grabbed = held.current && ring - held.current.ring
      c.strokeStyle = shown ? (grabbed === 0 ? "#fff" : "rgb(255 255 255 / 80%)") : style.getPropertyValue("--ring-edge")
      c.lineWidth = grabbed === 0 || grabbed === 1 ? 4 : 2
      c.stroke()
    }
  }

  // Painted once, sharp on this screen.
  useEffect(() => {
    const side = Math.round(canvas.current!.clientWidth * devicePixelRatio)
    canvas.current!.width = canvas.current!.height = side
    picture.current = document.createElement("canvas")
    picture.current.width = picture.current.height = side
    const c = picture.current.getContext("2d")!
    c.setTransform(side / WIDTH, 0, 0, side / WIDTH, side / 2, side / 2)
    paint(c, random)
  }, [random])
  useEffect(draw)

  useFrame(phase === "playing", (seconds) => {
    if (!held.current) {
      turned.current = turned.current.map((angle) => {
        const to = rest(angle)
        return Math.abs(to - angle) < 0.05 ? to : angle + (to - angle) * Math.min(1, seconds * 18)
      })
    }
    draw()
  })

  const down = (event: PointerEvent) => {
    const { x, y } = onBoard(event)
    const ring = ringAt(Math.hypot(x, y))
    if (phase !== "playing" || solved || ring < 0 || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    turned.current = turned.current.map(rest)
    held.current = { ring, angle: Math.atan2(y, x) / RADIANS }
  }
  const move = (event: PointerEvent) => {
    if (!held.current) return
    const { x, y } = onBoard(event)
    const angle = Math.atan2(y, x) / RADIANS
    // The short way around, also across the left side, where the angle jumps.
    const by = ((((angle - held.current.angle) % 360) + 540) % 360) - 180
    turned.current = turnRing(turned.current, held.current.ring, by)
    held.current.angle = angle
  }
  const up = () => {
    if (!held.current) return
    held.current = null
    if (!isWhole(turned.current)) return
    setSolved(true)
    finish({ found: 1, mistakes: 0, cleared: true }, 1000)
  }

  useTest({ turned: () => [...turned.current], edges: EDGES })

  return (
    <>
      {phase === "playing" && <Stopwatch running={!solved} clock={clock} />}
      <canvas
        ref={canvas}
        aria-label="A picture cut into rings"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="absolute inset-0 size-full touch-none rounded-full"
      />
    </>
  )
}
