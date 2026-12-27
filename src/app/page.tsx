import type { ReactNode } from "react"

/** A page of the app window: its name, its controls and its content. */
export function Page({ title, controls, children }: { title: string; controls?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col px-5 pb-5 print:block print:p-0">
      <header data-drag className="flex h-16 shrink-0 items-center justify-between gap-4 pt-1 print:hidden">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {controls}
      </header>
      {children}
    </div>
  )
}
