import {
  Aperture,
  Blocks,
  Cherry,
  CircleDashed,
  CircleGauge,
  Crosshair,
  DoorOpen,
  Droplet,
  Flag,
  FlaskConical,
  Gem,
  Layers,
  type LucideProps,
  MoveUpRight,
  Music,
  Orbit,
  Palette,
  Pin,
  Rocket,
  Route,
  Scissors,
  Sigma,
  Sparkles,
  Star,
  Timer,
  Tornado,
} from "lucide-react"
import type { ComponentType } from "react"
import { type Game, GAMES } from "@/lib/games"
import { cn } from "@/lib/utils"

const ICONS: Record<Game, ComponentType<LucideProps>> = {
  merge: Cherry,
  circle: CircleDashed,
  blocks: Blocks,
  pins: Pin,
  rings: Orbit,
  arrows: MoveUpRight,
  escape: DoorOpen,
  ink: Droplet,
  tower: Layers,
  path: Route,
  slice: Scissors,
  chain: Sparkles,
  sweep: CircleGauge,
  pour: FlaskConical,
  leap: Rocket,
  follow: Gem,
  shade: Palette,
  belt: Crosshair,
  echo: Music,
  stars: Star,
  race: Flag,
  exact: Timer,
  align: Aperture,
  tunnel: Tornado,
  sums: Sigma,
}

/** A game's icon on a round spot of its own color. */
export function GameIcon({ game, className }: { game: Game; className?: string }) {
  const Icon = ICONS[game]
  return (
    <span
      aria-hidden
      style={{ backgroundColor: GAMES[game].color }}
      className={cn("grid shrink-0 place-items-center rounded-full text-white print:[print-color-adjust:exact]", className)}
    >
      <Icon className="size-[54%]" />
    </span>
  )
}
