import { Segmented } from "@/components/segmented"
import { LEVELS, type Level, range } from "@/lib/rules/rings"

export function LevelPicker({ level, onChange }: { level: Level; onChange: (level: Level) => void }) {
  return (
    <Segmented
      label="Numbers"
      value={level}
      onChange={onChange}
      options={LEVELS.map((value) => ({ value, label: value === level ? range(value) : String(value) }))}
    />
  )
}
