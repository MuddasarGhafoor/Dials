import type { ReactNode } from "react"

/** How much of the daily goal is done, as a ring around its content. */
export function GoalRing({ done, goal, width = 9, children }: { done: number; goal: number; width?: number; children: ReactNode }) {
  const radius = 50 - width / 2
  const share = Math.min(1, done / goal)
  return (
    <div className="relative grid size-full place-items-center">
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 -rotate-90 fill-none stroke-good" strokeWidth={width}>
        <circle cx="50" cy="50" r={radius} className="opacity-20" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          pathLength={100}
          strokeLinecap="round"
          strokeDasharray="100 200"
          strokeDashoffset={100 * (1 - share)}
          className="transition-[stroke-dashoffset,opacity] duration-700"
          opacity={share ? 1 : 0}
        />
      </svg>
      {children}
    </div>
  )
}
