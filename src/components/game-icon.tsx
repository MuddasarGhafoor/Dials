import { Aperture, CircleGauge, Droplet, Eye, type LucideProps, Orbit, Repeat, Route, Sigma, Star } from "lucide-react"
import type { ComponentType } from "react"
import type { Game } from "@/lib/games"

const ICONS: Record<Game, ComponentType<LucideProps>> = {
  rings: Orbit,
  follow: Eye,
  path: Route,
  sweep: CircleGauge,
  stars: Star,
  echo: Repeat,
  align: Aperture,
  ink: Droplet,
  sums: Sigma,
}

export function GameIcon({ game, ...props }: LucideProps & { game: Game }) {
  const Icon = ICONS[game]
  return <Icon aria-hidden {...props} />
}
