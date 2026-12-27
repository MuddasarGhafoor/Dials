import { Tabs } from "@base-ui/react/tabs"

interface Props<T extends string | number> {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
}

/** A row of choices with a pill that slides to the chosen one. */
export function Segmented<T extends string | number>({ value, options, onChange, label }: Props<T>) {
  return (
    <Tabs.Root value={value} onValueChange={(next) => onChange(next as T)}>
      <Tabs.List aria-label={label} activateOnFocus className="relative isolate flex rounded-full bg-secondary p-0.5">
        <Tabs.Indicator className="absolute top-0.5 bottom-0.5 left-0 -z-10 w-(--active-tab-width) translate-x-(--active-tab-left) rounded-full bg-white shadow-sm transition-[translate,width] duration-200 dark:bg-white/25" />
        {options.map((option) => (
          <Tabs.Tab
            key={option.value}
            value={option.value}
            className="h-6.5 rounded-full px-3.5 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {option.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  )
}
