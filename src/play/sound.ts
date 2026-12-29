// The notes the games play. They are made on the spot, so there are no sound files.

/** Five notes that sound well in any order, in half steps. */
const SCALE = [0, 2, 4, 7, 9]
const LOWEST = 262
const HIGHEST_STEP = 22

let context: AudioContext | undefined
let on = true

export const setSound = (value: boolean): void => void (on = value)

/** Pages may only make sounds after a click or a key, so this is called on every one. */
export function wakeSound(): void {
  if (!on) return
  context ??= new AudioContext()
  if (context.state === "suspended") void context.resume()
}

interface Tone {
  kind?: OscillatorType
  /** Seconds. */
  length?: number
  loud?: number
  /** Seconds to wait first. */
  after?: number
}

/** Plays a note, each step a little higher than the one before. */
export function note(step: number, { kind = "triangle", length = 0.18, loud = 0.12, after = 0 }: Tone = {}): void {
  if (!on || context?.state !== "running") return
  const height = Math.min(Math.round(step), HIGHEST_STEP)
  const start = context.currentTime + after
  const voice = context.createOscillator()
  const volume = context.createGain()
  voice.type = kind
  voice.frequency.value = LOWEST * 2 ** (Math.floor(height / 5) + SCALE[((height % 5) + 5) % 5]! / 12)
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(loud, start + 0.006)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length)
  voice.connect(volume).connect(context.destination)
  voice.start(start)
  voice.stop(start + length)
}

/** Three notes going up. */
export const cheer = (step = 7): void => [0, 2, 5].forEach((up, index) => note(step + up, { length: 0.3, after: index * 0.075 }))

export const thud = (): void => note(-6, { kind: "sawtooth", length: 0.3, loud: 0.07 })
