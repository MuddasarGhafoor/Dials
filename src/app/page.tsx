import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * A page of the app window: its name, its controls and its content, which scrolls when the window is too low for it.
 * Tall pages stretch and shrink with the window, but not below what charts and tables need.
 */
export function Page({ title, controls, tall, children }: { title: string; controls?: ReactNode; tall?: boolean; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col pb-5 print:block print:p-0">
      <header data-drag className="flex h-16 shrink-0 items-center justify-between gap-4 px-5 pt-1 print:hidden">
        <h1 className="text-xl font-semibold tracking-tight whitespace-nowrap">{title}</h1>
        {controls}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 print:overflow-visible print:p-0">
        <div className={cn("flex min-h-full flex-col print:block", tall && "h-full min-h-[34rem]")}>{children}</div>
      </div>
    </div>
  )
}
