export type Deck = { start: number; end: number; x: number; width: number; up: number }
export type Course = { name: string; decks: Deck[]; finish: number }
export const HEIGHT = 8,
  STEP = 1 / 120
export type Action = 'jump' | 'dash' | 'flip'
export type Cue = Action | 'fall' | 'land' | 'save' | 'finish'

// Distances are measured along the skyline. A negative gap is a transfer
// zone where both the floor and the overhead path are in reach.
function course(name: string, spans: number[][]): Course {
  let end = -6,
    up = 1
  const decks = spans.map(([length, gap, x, width]) => {
    const start = end + gap
    if (gap < 0) up *= -1
    end = start + length
    return { start, end, x, width, up }
  })
  return { name, decks, finish: end - 8 }
}
export const courses = [
  course('Skyline', [
    [27, 0, 0, 11],
    [23, 4, 0, 10],
    [27, 5, 1, 10],
    [32, -7, 1, 10],
    [22, 5, -1, 10],
    [36, -7, -1, 10],
    [25, 6, 1, 10],
    [29, 10, 0, 12],
  ]),
  course('Crosswind', [
    [26, 0, 0, 10],
    [22, 5, 5, 8],
    [27, 6, 9, 8],
    [30, -6, 9, 8],
    [24, 6, 3, 8],
    [24, 5, -2, 7],
    [29, -7, -3, 8],
    [28, 11, -7, 8],
    [28, -6, -7, 7],
    [28, 6, -1, 8],
    [29, -7, 0, 11],
  ]),
  course('Apex', [
    [26, 0, 0, 9],
    [24, 10, -4, 7],
    [23, 6, -10, 7],
    [29, -5, -10, 7],
    [25, 11, -6, 7],
    [22, 6, 0, 6],
    [29, -5, 1, 7],
    [26, 11, 6, 7],
    [30, -5, 6, 7],
    [26, 6, 0, 6],
    [26, 11, -5, 7],
    [28, -5, -6, 7],
    [24, 6, 1, 7],
    [30, 12, 4, 10],
  ]),
]
export function exitType(track: Course, i: number) {
  const d = track.decks[i],
    n = track.decks[i + 1]
  return !n ? 'finish' : d.up !== n.up ? 'flip' : n.start - d.end > 8 ? 'dash' : 'jump'
}
// Leave a small margin on the longest gaps. At full speed a normal jump
// travels 9.5 m, and a forward dash adds just over 5 m.
export function takeoff(track: Course, i: number) {
  const type = exitType(track, i)
  if (type === 'finish') return 0
  if (type === 'flip') return 6
  const gap = track.decks[i + 1].start - track.decks[i].end
  return type === 'dash' ? Math.min(3.5, 14.3 - gap) : Math.min(4.2, 9.2 - gap)
}
export function clock(s: number) {
  return [Math.floor(s / 60), Math.floor(s) % 60, Math.floor(s * 100) % 100]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
    .replace(/:(\d\d)$/, '.$1')
}
const approach = (a: number, b: number, amount: number) =>
  a + Math.max(-amount, Math.min(amount, b - a))
export class Run {
  x = 0
  s = 0
  y = 0
  vx = 0
  vs = 0
  vy = 0
  up = 1
  yaw = 0
  pitch = -0.14
  checkpoint = 0
  ground = true
  started = false
  done = false
  elapsed = 0
  falls = 0
  cooldown = 0
  boost = 0
  canFlip = true
  grace = 0
  buffer = 0
  constructor(
    public track: Course,
    public cue: (action: Cue) => void = () => {},
  ) {}
  get deck() {
    return this.track.decks[this.checkpoint]
  }
  get speed() {
    return Math.hypot(this.vx, this.vs)
  }
  get remaining() {
    return this.deck.end - this.s
  }
  respawn() {
    this.falls++
    const d = this.deck
    this.x = d.x
    this.s = this.checkpoint ? d.start + 4 : 0
    this.up = d.up
    this.y = d.up === 1 ? 0 : HEIGHT
    this.pitch = -0.14
    this.yaw = 0
    this.vx = this.vs = this.vy = this.boost = this.cooldown = this.buffer = 0
    this.ground = this.canFlip = true
    this.cue('fall')
  }
  tick(forward: number, right: number, actions: Set<Action>) {
    if (this.done) return
    if (forward || right || actions.size) this.started = true
    if (!this.started) return
    this.elapsed += STEP
    this.cooldown = Math.max(0, this.cooldown - STEP)
    this.boost = Math.max(0, this.boost - STEP)
    this.grace = this.ground ? 0.11 : this.grace - STEP
    this.buffer = actions.has('jump') ? 0.14 : this.buffer - STEP
    if (actions.has('flip') && this.canFlip) {
      this.up *= -1
      this.vy = -this.up * 4
      this.ground = this.canFlip = false
      this.grace = this.buffer = 0
      this.cue('flip')
    } else if (this.buffer > 0 && this.grace > 0) {
      this.vy = this.up * 11.55
      this.buffer = this.grace = 0
      this.ground = false
      this.cue('jump')
    }
    const dash = actions.has('dash') && !this.cooldown
    if (dash) {
      this.cooldown = 1.35
      this.boost = 0.27
      if (!forward && !right) forward = 1
      this.cue('dash')
    }
    const cos = Math.cos(this.yaw),
      sin = Math.sin(this.yaw)
    const rate = (dash ? 32 : 12) / Math.max(1, Math.hypot(right, forward))
    if (!this.boost || dash) {
      const a = dash ? 80 : (this.ground ? 63 : 30) * STEP
      this.vx = approach(this.vx, (forward * sin + right * this.up * cos) * rate, a)
      this.vs = approach(this.vs, (forward * cos - right * this.up * sin) * rate, a)
    } else if (this.boost <= STEP) {
      this.vx *= 12 / 32
      this.vs *= 12 / 32
    }
    this.x += this.vx * STEP
    this.s += this.vs * STEP
    const old = this.y
    this.vy -= this.up * 29 * STEP
    this.y += this.vy * STEP
    const surface = this.up === 1 ? 0 : HEIGHT
    let landed = false
    if ((old - surface) * this.up >= 0 && (this.y - surface) * this.up <= 0) {
      const id = this.track.decks.findIndex(
        (d) =>
          d.up === this.up &&
          Math.abs(this.x - d.x) < d.width / 2 + 0.14 &&
          this.s >= d.start - 0.14 &&
          this.s <= d.end + 0.14,
      )
      if (id >= 0) {
        this.y = surface
        this.vy = 0
        this.canFlip = true
        landed = true
        if (id > this.checkpoint) {
          this.checkpoint = id
          this.cue('save')
        } else if (!this.ground) this.cue('land')
      }
    }
    this.ground = landed
    if (this.y < -3.4 || this.y > HEIGHT + 3.4) this.respawn()
    if (
      this.checkpoint === this.track.decks.length - 1 &&
      this.s >= this.track.finish &&
      Math.abs(this.x - this.deck.x) <= this.deck.width / 2 &&
      this.up === this.deck.up
    ) {
      this.done = true
      this.cue('finish')
    }
  }
}
