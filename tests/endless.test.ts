import assert from "node:assert/strict"
import { test } from "node:test"
import { TAU, turn } from "../src/lib/rules/angles.ts"
import * as blocks from "../src/lib/rules/blocks.ts"
import * as chain from "../src/lib/rules/chain.ts"
import * as close from "../src/lib/rules/close.ts"
import * as escape from "../src/lib/rules/escape.ts"
import * as leap from "../src/lib/rules/leap.ts"
import { seeded } from "../src/lib/rules/luck.ts"
import * as merge from "../src/lib/rules/merge.ts"
import * as pins from "../src/lib/rules/pins.ts"
import * as race from "../src/lib/rules/race.ts"
import * as tower from "../src/lib/rules/tower.ts"
import * as tunnel from "../src/lib/rules/tunnel.ts"

const FRAME = 1 / 60
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

test("merge: balls stay in the bowl, pairs become one, and a full bowl ends it", () => {
  for (let round = 0; round < 6; round++) {
    const random = seeded(`merge ${round}`)
    const game = merge.startMerge(random)
    let seconds = 0
    while (!merge.isFull(game)) {
      merge.dropBall(game, 40 + random() * 240, random)
      for (const { size, points } of merge.stepMerge(game, FRAME)) assert.equal(points, size * 5)
      for (const { x, y, size } of game.balls) {
        assert.ok(size < merge.RADII.length)
        assert.ok(x > 30 && x < 290 && y > -80 && y < 307, `a ball at ${x}, ${y}`)
      }
      seconds += FRAME
      assert.ok(seconds < 400, "never full")
    }
    assert.ok(seconds > 12, `full after ${seconds.toFixed(0)} s already`)
    assert.ok(game.points > 100)
  }
})

test("nothing gets lost when a frame takes no time, hardly any, or far too much", () => {
  const random = seeded("frames")
  const games = [
    [merge.startMerge(random), merge.stepMerge],
    [escape.startEscape(random), escape.stepEscape],
    [chain.startChain(7, random, 3), chain.stepChain],
    [leap.startLeap(random), leap.stepLeap],
    [race.startRace(random), race.stepRace],
    [tunnel.startTunnel(), tunnel.stepTunnel],
  ] as unknown as [object, (game: object, seconds: number, random: () => number) => unknown][]
  for (const [game, step] of games) {
    for (const seconds of [0, 0, 1e-7, 0.05, 0, FRAME, 0.05, 1e-7, FRAME]) step(game, seconds, random)
    assert.doesNotMatch(JSON.stringify(game, (_, value) => (Number.isNaN(value) ? "lost" : value)), /lost/)
  }
})

test("escape: the ball stays inside until the opening is in front of it", () => {
  const play = (aims: boolean, seed: string) => {
    const random = seeded(seed)
    const game = escape.startEscape(random)
    for (let seconds = 0; seconds < escape.ESCAPE_LIMIT; seconds += FRAME) {
      if (aims) game.aim = Math.atan2(game.y - 160 + game.vy * 0.05, game.x - 160 + game.vx * 0.05)
      escape.stepEscape(game, FRAME, random)
      assert.ok(Math.hypot(game.x - 160, game.y - 160) <= game.hoops[0]!.radius + escape.BALL + 8, "left without an opening")
    }
    return game.out
  }
  const seeds = ["a", "b", "c", "d"]
  const [idle, good] = [average(seeds.map((seed) => play(false, seed))), average(seeds.map((seed) => play(true, seed)))]
  assert.ok(good > 25 && good > idle * 1.8, `${good} with aim, ${idle} without`)
})

test("chain: the first levels are easy, the last ones are not, for a click in the best of a few places", () => {
  const rate = (level: number) => {
    let won = 0
    for (let round = 0; round < 60; round++) {
      const random = seeded(`chain ${level} ${round}`)
      const game = chain.startChain(7, random, level)
      // The place with the most dots around it.
      const near = ({ x, y }: chain.Mote) => game.motes.filter((other) => Math.hypot(other.x - x, other.y - y) < chain.REACH + 12).length
      const best = game.motes.reduce((one, other) => (near(other) > near(one) ? other : one))
      assert.ok(chain.light(game, best.x, best.y))
      assert.equal(chain.light(game, 1, 1), false, "one click only")
      while (!chain.isSpent(game)) chain.stepChain(game, FRAME)
      if (game.count >= chain.goalOf(game)) won++
    }
    return won / 60
  }
  const rates = chain.LEVELS.map((_, level) => rate(level))
  assert.ok(rates.slice(0, 3).every((value) => value > 0.6), rates.join(" "))
  assert.ok(rates.slice(-3).every((value) => value > 0.15 && value < 0.75), rates.join(" "))
})

test("race: every marble arrives, and no place in the row is better than the others", () => {
  const wins = Array<number>(race.MARBLES).fill(0)
  let slowest = 0
  for (let round = 0; round < 120; round++) {
    const random = seeded(`race ${round}`)
    const game = race.startRace(random)
    game.pick = 2
    let seconds = 0
    while (game.order.length < race.MARBLES) {
      race.stepRace(game, FRAME, random)
      seconds += FRAME
      assert.ok(seconds < 90, "a marble is stuck")
    }
    slowest = Math.max(slowest, seconds)
    wins[game.order[0]!]!++
  }
  assert.ok(Math.min(...wins) >= 10 && Math.max(...wins) <= 42, `wins ${wins.join(" ")}`)
})

test("race: pushes help", () => {
  const places = (pushes: boolean) =>
    average(
      Array.from({ length: 80 }, (_, round) => {
        const random = seeded(`push ${round}`)
        const game = race.startRace(random)
        game.pick = 2
        for (let seconds = 0; race.placeOf(game) < 0; seconds += FRAME) {
          if (pushes && Math.abs(game.marbles[2]!.vy) < 30 && seconds > 1 && game.marbles[2]!.slips < -1) race.pushOn(game)
          race.stepRace(game, FRAME, random)
        }
        return race.placeOf(game)
      }),
    )
  const [with3, without] = [places(true), places(false)]
  assert.ok(with3 < without - 0.4, `${with3.toFixed(2)} with pushes, ${without.toFixed(2)} without`)
})

test("pins: ten levels can be done by waiting for room, and touching pins end it", () => {
  let game = pins.startLevel(1)
  for (let level = 1; level <= 10; level++) {
    while (game.left) {
      let waited = 0
      const room = () => {
        const at = Math.PI / 2 - game.turned
        return game.pins.every((pin) => Math.abs(turn(pin, at)) > pins.APART * 1.15)
      }
      while (!room()) {
        pins.turnDial(game, FRAME)
        assert.ok((waited += FRAME) < 12, `no room in level ${level}`)
      }
      assert.ok(pins.stick(game))
    }
    game = pins.startLevel(level + 1, game.count)
  }
  game.turned = 0.2
  assert.ok(pins.stick(game))
  assert.equal(pins.stick(game), false, "two at the same place")
})

test("tower: exact slabs keep their size, others are cut, and a miss ends it", () => {
  const game = tower.startTower()
  for (let floor = 1; floor <= 30; floor++) {
    game.at = game.slabs.at(-1)![tower.axis(game)] + 2
    assert.ok(tower.land(game).kept)
    assert.equal(tower.floors(game), floor)
  }
  assert.equal(game.slabs.at(-1)!.width, tower.FULL)
  const along = tower.axis(game)
  const size = along === "x" ? "width" : "depth"
  game.at = game.slabs.at(-1)![along] + 30
  const { kept, cut } = tower.land(game)
  assert.equal(kept![size], tower.FULL - 30)
  assert.equal(cut![size], 30)
  game.at = 129
  assert.equal(tower.land(game).kept, undefined)
})

test("leap: the next dial can always be reached from the one before", () => {
  for (let round = 0; round < 40; round++) {
    const random = seeded(`leap ${round}`)
    const game = leap.startLeap(random)
    while (game.on < 40) {
      const [here, next] = [game.wheels[game.on]!, game.wheels[game.on + 1]!]
      const way = Math.atan2(next.y - here.y, next.x - here.x)
      let happened: ReturnType<typeof leap.stepLeap> = null
      while (!happened) {
        if (Math.abs(turn(game.angle, way)) < 0.09) leap.jump(game)
        happened = leap.stepLeap(game, FRAME, random)
      }
      assert.equal(happened, "landed", `after ${game.on} jumps`)
    }
  }
})

test("leap: whoever stays too long is late", () => {
  const random = seeded("late")
  const game = leap.startLeap(random)
  for (let seconds = 0; seconds < 20; seconds += FRAME) assert.equal(leap.stepLeap(game, FRAME, random), null, "the first dial has no limit")
  while (!game.on) {
    const next = game.wheels[1]!
    if (Math.abs(turn(game.angle, Math.atan2(next.y - game.wheels[0]!.y, next.x - 160))) < 0.09) leap.jump(game)
    leap.stepLeap(game, FRAME, random)
  }
  let happened = null
  while (!happened) happened = leap.stepLeap(game, FRAME, random)
  assert.equal(happened, "late")
})

test("tunnel: a dot that always goes to the next opening gets far, one that stays does not", () => {
  const play = (moves: boolean, seed: string) => {
    const random = seeded(seed)
    const game = tunnel.startTunnel()
    while (game.passed < 150) {
      const next = game.gates.find(({ radius }) => radius < tunnel.TRACK)
      if (moves && next) game.aim = next.angle
      if (tunnel.stepTunnel(game, FRAME, random) === "hit") break
    }
    return game.passed
  }
  for (const seed of ["a", "b", "c", "d", "e"]) assert.equal(play(true, seed), 150)
  assert.ok(average(["a", "b", "c", "d", "e", "f"].map((seed) => play(false, seed))) < 8)
})

test("blocks: full lines burst, and it only ends when nothing fits", () => {
  const lengths: number[] = []
  for (let round = 0; round < 12; round++) {
    const random = seeded(`blocks ${round}`)
    const game = blocks.startBlocks(7, random)
    let moves = 0
    while (!blocks.isStuck(game) && moves < 600) {
      const places = game.hand.flatMap((held, hand) => (held ? blocks.placesFor(game, held.piece).map(([x, y]) => ({ hand, x, y })) : []))
      // The place where the piece touches the most.
      const touch = ({ hand, x, y }: (typeof places)[number]) =>
        game.hand[hand]!.piece.reduce((sum, [px, py]) => {
          const [ax, ay] = [x + px, y + py]
          const around = [[ax + 1, ay], [ax - 1, ay], [ax, ay + 1], [ax, ay - 1]] as const
          return sum + around.filter(([bx, by]) => bx < 0 || by < 0 || bx >= 8 || by >= 8 || game.board[by * 8 + bx] !== null).length
        }, 0)
      const { hand, x, y } = places.reduce((one, other) => (touch(other) > touch(one) ? other : one))
      const before = game.board.filter((color) => color !== null).length
      const size = game.hand[hand]!.piece.length
      const { squares, lines } = blocks.putPiece(game, hand, x, y, random)
      assert.equal(game.board.filter((color) => color !== null).length, before + size - squares.length)
      assert.equal(squares.length > 0, lines > 0)
      moves++
    }
    lengths.push(moves)
  }
  assert.ok(Math.min(...lengths) >= 6, lengths.join(" "))
})

test("circle: a perfect one gets 100, a wobbly one less, and it closes once around", () => {
  const trace = (radius: (angle: number) => number) => {
    const stroke = close.startStroke()
    let steps = 0
    for (let angle = 0; !close.draw(stroke, Math.cos(angle) * radius(angle), Math.sin(angle) * radius(angle)); angle += 0.02) assert.ok(++steps < 400, "never closed")
    return stroke
  }
  const perfect = trace(() => 90)
  assert.ok(perfect.percent > 99.9)
  assert.ok(Math.abs(perfect.around - TAU) < 0.15)
  const egg = trace((angle) => 90 + 12 * Math.sin(angle * 2)).percent
  const square = trace((angle) => 80 / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)))).percent
  assert.ok(egg > 70 && egg < 90, `${egg} for an egg`)
  assert.ok(square > 50 && square < egg, `${square} for a square`)
})

test("slice: every shape can be cut in half, and a quarter is not a half", () => {
  const random = seeded("slice")
  for (let round = 0; round < 40; round++) {
    const shapes = close.makeShapes(random)
    assert.equal(shapes.length, close.SLICES)
    for (const shape of shapes) {
      for (const [x, y] of shape) assert.ok(Math.hypot(x, y) < 145, `a corner ${Math.hypot(x, y).toFixed(0)} from the middle`)
      const cuts = Array.from({ length: 281 }, (_, step) => close.cut(shape, [step - 140, -200], [step - 140, 200])?.percent ?? 0)
      const best = Math.max(...cuts)
      assert.ok(best > 97, `only ${best}`)
    }
  }
  const square: [number, number][] = [[0, 0], [100, 0], [100, 100], [0, 100]]
  assert.equal(close.cut(square, [25, -10], [25, 110])!.percent, 50)
  assert.equal(close.cut(square, [200, 0], [200, 100]), null, "past the shape")
  assert.equal(close.cut(square, [50, 50], [51, 50]), null, "too short to be a cut")
})

test("shade: the same color is 100, another one is far less", () => {
  const random = seeded("shade")
  for (let round = 0; round < 200; round++) {
    const shade = close.makeShade(random)
    assert.equal(close.match(shade, shade), 100)
    const [hue, strength, light] = shade
    assert.ok(close.match(shade, [(hue + 0.5) % 1, strength, light]) < 75)
    assert.ok(close.match(shade, [hue + 0.02, strength, light]) > 85)
  }
  assert.deepEqual(close.rgb([0, 1, 1]), [255, 0, 0])
  assert.deepEqual(close.rgb([1 / 3, 1, 1]), [0, 255, 0])
  assert.deepEqual(close.rgb([0.7, 0, 1]), [255, 255, 255])
})

test("exact: half a second off costs more on a short time", () => {
  assert.equal(close.accuracy(5, 5), 100)
  assert.equal(close.accuracy(4.5, 5), 90)
  assert.equal(close.accuracy(2.5, 2), 75)
  assert.equal(close.tenths([97.4, 90.5]), 940)
  const times = close.makeTimes(seeded("times"))
  assert.equal(new Set(times).size, close.STOPS)
})
