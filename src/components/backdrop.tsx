import { useEffect, useRef } from "react"
import { onChange, onPosition, type Wallpaper, wallpaper, wallpaperPicture } from "@/lib/native"
import { onThemeChange } from "@/lib/theme"
import { tone } from "@/lib/tone"

/** The wallpaper is drawn this small and stretched. Blurred, nobody can tell, and it costs next to nothing. */
const HEIGHT = 180

/** Draws the picture the way Windows places it on the desktop. */
function lay(c: CanvasRenderingContext2D, picture: ImageBitmap, { width, height, fit }: Wallpaper, scale: number) {
  if (fit === "stretch") return c.drawImage(picture, 0, 0, width * scale, height * scale)
  const across = width / picture.width
  const down = height / picture.height
  const zoom = scale * (fit === "fill" ? Math.max(across, down) : fit === "fit" ? Math.min(across, down) : 1)
  const [w, h] = [picture.width * zoom, picture.height * zoom]
  if (fit === "tile") {
    for (let y = 0; y < height * scale; y += h) for (let x = 0; x < width * scale; x += w) c.drawImage(picture, x, y, w, h)
  } else {
    c.drawImage(picture, (width * scale - w) / 2, (height * scale - h) / 2, w, h)
  }
}

/** The blurred wallpaper exactly behind this window, so the window looks like glass. */
export function Backdrop({ blur, onReady }: { blur: number; onReady?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const ready = useRef(onReady)
  ready.current = onReady

  useEffect(() => {
    const shown = canvas.current!
    const plain = document.createElement("canvas")
    let area: Wallpaper | null = null
    let at = { x: 0, y: 0 }
    let latest = 0
    let settling = 0

    const place = () => {
      if (!area) return
      const box = shown.parentElement!.getBoundingClientRect()
      const [x, y] = [(area.x - at.x) / devicePixelRatio - box.left, (area.y - at.y) / devicePixelRatio - box.top]
      shown.style.width = `${area.width / devicePixelRatio}px`
      shown.style.height = `${area.height / devicePixelRatio}px`
      shown.style.transform = `translate(${x}px, ${y}px)`
    }

    const paint = () => {
      if (!plain.width) return
      const pixels = plain.getContext("2d")!.getImageData(0, 0, plain.width, plain.height)
      tone(pixels.data, document.documentElement.classList.contains("dark"))
      shown.width = plain.width
      shown.height = plain.height
      shown.getContext("2d")!.putImageData(pixels, 0, 0)
    }

    const load = async () => {
      const mine = ++latest
      try {
        const [found, bytes] = await Promise.all([wallpaper(), wallpaperPicture()])
        const picture = bytes.byteLength ? await createImageBitmap(new Blob([bytes])).catch(() => null) : null
        if (mine !== latest) return
        area = found
        const scale = HEIGHT / found.height
        plain.width = Math.round(found.width * scale)
        plain.height = HEIGHT
        const c = plain.getContext("2d", { willReadFrequently: true })!
        c.fillStyle = `rgb(${found.color.join(" ")})`
        c.fillRect(0, 0, plain.width, plain.height)
        if (picture) {
          // Sharp first, since blurring fades the outermost edge.
          lay(c, picture, found, scale)
          c.filter = `blur(${blur * devicePixelRatio * scale}px) saturate(1.5)`
          lay(c, picture, found, scale)
          picture.close()
        }
        paint()
        place()
      } catch (error) {
        console.error(error)
      } finally {
        if (mine === latest) ready.current?.()
      }
    }

    void load()
    const stops = [
      onPosition((position) => {
        at = position
        place()
        // Moved to another screen, which may have another wallpaper.
        clearTimeout(settling)
        settling = window.setTimeout(() => {
          const [x, y] = [at.x + (innerWidth * devicePixelRatio) / 2, at.y + (innerHeight * devicePixelRatio) / 2]
          const inside = area && x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height
          if (area && !inside) void load()
        }, 300)
      }),
      onChange("wallpaper-changed", () => void load()),
      onThemeChange(paint),
    ]
    addEventListener("resize", place)
    return () => {
      latest++
      clearTimeout(settling)
      for (const stop of stops) stop()
      removeEventListener("resize", place)
    }
  }, [blur])

  return <canvas ref={canvas} className="absolute top-0 left-0 max-w-none origin-top-left print:hidden" />
}
