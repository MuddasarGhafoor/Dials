import assert from "node:assert/strict"
import { test } from "node:test"
import { firstSteps, longer } from "../src/lib/rules/echo.ts"
import { dealCups, gemsAfter, moved } from "../src/lib/rules/follow.ts"
import { COLORS, nextWord, refill, TANK } from "../src/lib/rules/ink.ts"
import { seeded } from "../src/lib/rules/luck.ts"
import { dealSum, total } from "../src/lib/rules/sums.ts"
import { ahead, markWidth, moveHand, startSweep, stopHand } from "../src/lib/rules/sweep.ts"

const FRAME = 1 / 60

test("the same seed always deals the same, another one does not", () => {
  const deal = (seed: string) => Array.from({ length: 5 }, seeded(seed))
  assert.deepEqual(deal("path 2026-12-29"), deal("path 2026-12-29"))
  assert.notDeepEqual(deal("path 2026-12-29"), deal("path 2026-12-30"))
  const random = seeded("spread")
  const values = Array.from({ length: 10_000 }, random)
  assert.ok(values.every((value) => value >= 0 && value < 1))
  assert.ok(Math.abs(values.reduce((sum, value) => sum + value, 0) / values.length - 0.5) < 0.02)
})

test("follow: the gems end up where the swaps lead, and every step changes something", () => {
  const random = seeded("follow")
  for (let level = 1; level <= 40; level++) {
    const deal = dealCups(level, random)
    assert.ok(deal.cups >= 3 && deal.cups <= 8)
    assert.equal(new Set(deal.gems).size, level < 5 ? 1 : 2, "gems have a cup each")
    const cups = Array.from({ length: deal.cups }, (_, cup) => cup)
    for (const step of deal.steps) {
      const after = cups.map((cup) => moved(cup, step))
      assert.deepEqual(after.toSorted((a, b) => a - b), cups, "no cup is lost")
      assert.equal(after.filter((place, cup) => place !== cup).length, level < 7 ? 2 : 4)
    }
    assert.equal(new Set(gemsAfter(deal)).size, deal.gems.length)
  }
  assert.ok(dealCups(9, random).pace < dealCups(1, random).pace)
})

test("echo: starts with three steps and never repeats a field at once", () => {
  const random = seeded("echo")
  let steps = firstSteps(random)
  assert.equal(steps.length, 3)
  while (steps.length < 300) {
    const next = longer(steps, random)
    assert.deepEqual(next.slice(0, -1), steps, "the row stays and grows")
    steps = next
  }
  assert.ok(steps.every((field, index) => field >= 0 && field < 8 && field !== steps[index - 1]))
})

test("ink: always another ink, and mostly a word that lies", () => {
  const random = seeded("ink")
  let before: number | null = null
  let honest = 0
  for (let count = 0; count < 2000; count++) {
    const { ink, word } = nextWord(before, random)
    assert.ok(COLORS[ink] && COLORS[word])
    assert.notEqual(ink, before)
    if (ink === word) honest++
    before = ink
  }
  assert.ok(honest > 300 && honest < 500, `${honest} of 2000 were honest`)
})

test("ink: time runs out sooner or later, however quick somebody is", () => {
  const lasts = (perClick: number) => {
    let [left, right] = [TANK, 0]
    while (left > 0 && right < 5000) left = Math.min(TANK, left - perClick + refill(++right))
    return right
  }
  assert.ok(lasts(1.4) > 15 && lasts(1.4) < 60, `${lasts(1.4)} at a calm pace`)
  assert.ok(lasts(0.75) > lasts(1.4) && lasts(0.75) < 150, `${lasts(0.75)} at a quick one`)
})

test("sweep: a new mark is always ahead, and stopping over it always hits", () => {
  const random = seeded("sweep")
  const sweep = startSweep(random)
  for (let hit = 1; hit <= 200; hit++) {
    assert.ok(ahead(sweep) > markWidth(sweep.hits) && ahead(sweep) < 180, `mark ${ahead(sweep)} degrees ahead`)
    while (Math.abs(ahead(sweep)) > 5) assert.equal(moveHand(sweep, FRAME, random), false, "missed before it was reached")
    assert.equal(stopHand(sweep, random), true)
    assert.deepEqual([sweep.hits, sweep.misses], [hit, 0])
  }
})

test("sweep: stopping too early and passing the mark are both misses", () => {
  const random = seeded("misses")
  const sweep = startSweep(random)
  assert.equal(stopHand(sweep, random), false)
  assert.deepEqual([sweep.hits, sweep.misses, sweep.way], [0, 1, -1])
  let passed = false
  for (let frame = 0; frame < 600 && !passed; frame++) passed = moveHand(sweep, FRAME, random)
  assert.ok(passed)
  assert.deepEqual([sweep.hits, sweep.misses, sweep.way], [0, 2, -1], "the hand goes on the same way")
  assert.ok(ahead(sweep) > 0)
})

test("sums: every target can be reached, with three numbers from the fourth sum on", () => {
  const random = seeded("sums")
  for (let solved = 0; solved < 500; solved++) {
    const { values, target, answer } = dealSum(solved, random)
    assert.equal(new Set(values).size, 9)
    assert.equal(answer.length, solved < 3 ? 2 : 3)
    assert.equal(total(values, answer), target)
  }
})
