import type { Game } from "@/lib/games"
import type { Scene, Stage } from "@/play/scene"
import { Align } from "@/play/scenes/align"
import { Arrows } from "@/play/scenes/arrows"
import { Belt } from "@/play/scenes/belt"
import { Blocks } from "@/play/scenes/blocks"
import { Chain } from "@/play/scenes/chain"
import { Circle } from "@/play/scenes/circle"
import { Echo } from "@/play/scenes/echo"
import { Escape } from "@/play/scenes/escape"
import { Exact } from "@/play/scenes/exact"
import { Follow } from "@/play/scenes/follow"
import { Ink } from "@/play/scenes/ink"
import { Leap } from "@/play/scenes/leap"
import { Merge } from "@/play/scenes/merge"
import { Path } from "@/play/scenes/path"
import { Pins } from "@/play/scenes/pins"
import { Pour } from "@/play/scenes/pour"
import { Race } from "@/play/scenes/race"
import { Rings } from "@/play/scenes/rings"
import { Shade } from "@/play/scenes/shade"
import { Slice } from "@/play/scenes/slice"
import { Stars } from "@/play/scenes/stars"
import { Sums } from "@/play/scenes/sums"
import { Sweep } from "@/play/scenes/sweep"
import { Tower } from "@/play/scenes/tower"
import { Tunnel } from "@/play/scenes/tunnel"

interface Look {
  scene: new (stage: Stage) => Scene
  /** The colors behind it, from the top to the bottom. */
  back: [top: string, bottom: string]
}

export const SCENES: Record<Game, Look> = {
  merge: { scene: Merge, back: ["#fff1d6", "#ffd3e6"] },
  circle: { scene: Circle, back: ["#0f1115", "#1f2a3a"] },
  blocks: { scene: Blocks, back: ["#22306b", "#3b2a78"] },
  pins: { scene: Pins, back: ["#fff7e0", "#ffd6c2"] },
  rings: { scene: Rings, back: ["#12143f", "#3a1c6e"] },
  arrows: { scene: Arrows, back: ["#f4f7ff", "#dce6ff"] },
  escape: { scene: Escape, back: ["#0b1030", "#2b0f3f"] },
  ink: { scene: Ink, back: ["#fffdf7", "#f1ece1"] },
  tower: { scene: Tower, back: ["#c9e9ff", "#f3d9ff"] },
  path: { scene: Path, back: ["#0d1b3e", "#12405c"] },
  slice: { scene: Slice, back: ["#fff4e8", "#ffe0ef"] },
  chain: { scene: Chain, back: ["#101935", "#0a3b52"] },
  sweep: { scene: Sweep, back: ["#1b0f3b", "#4a1150"] },
  pour: { scene: Pour, back: ["#e6fbff", "#d7e2ff"] },
  leap: { scene: Leap, back: ["#1a1446", "#5a2a82"] },
  follow: { scene: Follow, back: ["#1f2a6b", "#7a2f8f"] },
  shade: { scene: Shade, back: ["#f6f6f8", "#e3e6ee"] },
  belt: { scene: Belt, back: ["#e9e4ff", "#cfe6ff"] },
  echo: { scene: Echo, back: ["#101024", "#24244a"] },
  stars: { scene: Stars, back: ["#fbf6ff", "#dfe9ff"] },
  race: { scene: Race, back: ["#dff3ff", "#b9d4ff"] },
  exact: { scene: Exact, back: ["#0a3d2e", "#0b5d57"] },
  align: { scene: Align, back: ["#10233f", "#1d4a6a"] },
  tunnel: { scene: Tunnel, back: ["#0c0620", "#1d0b3a"] },
  sums: { scene: Sums, back: ["#dcfbef", "#c4e4ff"] },
}
