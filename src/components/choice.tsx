import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

interface Props<T extends string> {
  label: string
  value: T
  /** The name of every value, in order. */
  options: [value: T, name: string][]
  onChange: (value: T) => void
  className?: string
}

/** A round button that opens a list of choices. */
export function Choice<T extends string>({ label, value, options, onChange, className }: Props<T>) {
  return (
    <Select value={value} onValueChange={(choice) => choice && onChange(choice as T)} items={Object.fromEntries(options)}>
      <SelectTrigger aria-label={label} className={cn("rounded-full pl-3.5", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="end" className="max-h-80 rounded-xl backdrop-blur-xl">
        <SelectGroup>
          {options.map(([choice, name]) => (
            <SelectItem key={choice} value={choice}>
              {name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
