import type { ComponentType } from "react"
import type { Game } from "@/lib/games"
import { Align } from "@/play/align"
import { Echo } from "@/play/echo"
import { Follow } from "@/play/follow"
import { Ink } from "@/play/ink"
import { Path } from "@/play/path"
import { Rings } from "@/play/rings"
import type { GameProps } from "@/play/stage"
import { Stars } from "@/play/stars"
import { Sums } from "@/play/sums"
import { Sweep } from "@/play/sweep"

export const BOARDS: Record<Game, ComponentType<GameProps>> = {
  rings: Rings,
  follow: Follow,
  path: Path,
  sweep: Sweep,
  stars: Stars,
  echo: Echo,
  align: Align,
  ink: Ink,
  sums: Sums,
}
