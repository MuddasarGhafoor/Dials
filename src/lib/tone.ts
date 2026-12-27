// Text has to stay readable on glass whatever the wallpaper looks like. So dark spots behind
// light glass are lifted and bright spots behind dark glass are dimmed, keeping their hue.

/** The darkest a wallpaper may be behind light glass, and the brightest behind dark glass. */
export const LIGHT_FLOOR = 0.5
export const DARK_CEILING = 0.085

const toLinear = (value: number): number => {
  const share = value / 255
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
}
const fromLinear = (value: number): number =>
  255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055)

/** How bright a color looks, from 0 to 1. */
export const luminance = (red: number, green: number, blue: number): number =>
  0.2126 * toLinear(red) + 0.7152 * toLinear(green) + 0.0722 * toLinear(blue)

export const contrast = (one: number, other: number): number =>
  (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05)

/** Changes RGBA pixels in place. */
export function tone(pixels: Uint8ClampedArray, dark: boolean): void {
  for (let i = 0; i < pixels.length; i += 4) {
    const bright = luminance(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!)
    const lift = dark ? 0 : Math.max(0, (LIGHT_FLOOR - bright) / (1 - bright))
    const dim = dark && bright > DARK_CEILING ? DARK_CEILING / bright : 1
    if (!lift && dim === 1) continue
    for (let channel = i; channel < i + 3; channel++) {
      const value = toLinear(pixels[channel]!) * dim
      pixels[channel] = fromLinear(value + (1 - value) * lift)
    }
  }
}
