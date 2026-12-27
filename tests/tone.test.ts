import assert from "node:assert/strict"
import { test } from "node:test"
import { contrast, DARK_CEILING, LIGHT_FLOOR, luminance, tone } from "../src/lib/tone.ts"

const COLORS = [
  [0, 0, 0],
  [255, 255, 255],
  [255, 0, 0],
  [0, 0, 255],
  [20, 90, 40],
  [250, 220, 90],
  [128, 128, 128],
]

test("text keeps enough contrast on glass over any wallpaper", () => {
  for (const color of COLORS) {
    for (const dark of [false, true]) {
      const pixels = new Uint8ClampedArray([...color, 255])
      tone(pixels, dark)
      const behind = luminance(pixels[0]!, pixels[1]!, pixels[2]!)
      if (dark) assert.ok(behind <= DARK_CEILING + 0.005, `${color} stays too bright: ${behind}`)
      else assert.ok(behind >= LIGHT_FLOOR - 0.005, `${color} stays too dark: ${behind}`)
      assert.ok(contrast(behind, dark ? 1 : luminance(28, 28, 30)) > 7)
      assert.equal(pixels[3], 255)
    }
  }
})

test("colors that already fit are left alone", () => {
  const light = new Uint8ClampedArray([255, 240, 200, 255])
  tone(light, false)
  assert.deepEqual([...light], [255, 240, 200, 255])
  const night = new Uint8ClampedArray([20, 24, 40, 255])
  tone(night, true)
  assert.deepEqual([...night], [20, 24, 40, 255])
})
