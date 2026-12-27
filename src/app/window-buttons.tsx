import { Maximize2, Minus, X } from "lucide-react"
import { useState } from "react"
import { closeWindow, hideWindow, setLarge } from "@/lib/native"
import { cn } from "@/lib/utils"

/** Kept outside the component, since the buttons are also shown during a round. */
let isLarge = false

/** Red closes, yellow puts the window away as it is, green makes it large and back. */
export function WindowButtons({ className }: { className?: string }) {
  const [large, setLargeShown] = useState(isLarge)
  const resize = () => {
    isLarge = !large
    setLargeShown(isLarge)
    void setLarge(isLarge)
  }
  const buttons = [
    { label: "Close", color: "bg-[#ff5f57]", icon: X, run: closeWindow },
    { label: "Hide", color: "bg-[#febc2e]", icon: Minus, run: hideWindow },
    { label: large ? "Usual size" : "Large", color: "bg-[#28c840]", icon: Maximize2, run: resize },
  ]
  return (
    <div className={cn("group flex gap-2", className)}>
      {buttons.map(({ label, color, icon: Icon, run }) => (
        <button
          key={color}
          type="button"
          aria-label={label}
          onClick={() => void run()}
          className={cn(
            "relative grid size-3 place-items-center rounded-full text-black/65 outline-none after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-ring",
            color,
          )}
        >
          <Icon strokeWidth={3} className="size-2 opacity-0 group-hover:opacity-100" />
        </button>
      ))}
    </div>
  )
}
