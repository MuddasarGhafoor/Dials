// Dates and times the way this computer writes them.

const day = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" })
const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
const longDay = new Intl.DateTimeFormat(undefined, { weekday: "long" })
const shortDay = new Intl.DateTimeFormat(undefined, { weekday: "short" })

export const dayText = (at: Date | number): string => day.format(at)
export const timeText = (at: Date | number): string => time.format(at)
export const weekday = (at: Date | number): string => longDay.format(at)
export const weekdayShort = (at: Date | number): string => shortDay.format(at)
export const whole = (value: number): string => String(Math.round(value))
