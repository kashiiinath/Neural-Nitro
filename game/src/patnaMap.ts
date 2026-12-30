import { north } from '../central/terrain'
import data from '../central/map.json'
import {
  angle,
  dist,
  random,
  delta,
  clamp,
  type Point,
  type Junction,
} from './network'
import type { District } from '../central/world'

// Pin each approach to a specific carriageway and direction, even at divided roads.
function approach(
  name: string,
  photo: string,
  way: number,
  startX: number,
  fraction: number,
  reverse = false,
) {
  const points = data.roads.find(([id]) => id === way)![2] as number[][]
  const i = points.findIndex(([x]) => x === startX)
  const [x, z] = points[i],
    [X, Z] = points[i + 1]
  const a = { x, z },
    b = { x: X, z: Z }
  return {
    name,
    photo,
    way,
    startX,
    x: x + (X - x) * fraction,
    z: z + (Z - z) * fraction,
    heading: reverse ? angle(b, a) : angle(a, b),
  }
}
export const locations = [
  approach('Golghar', 'golghar', 998710412, 459.1, 0.76, true),
  approach('Gandhi Maidan', 'maidan', 28737151, 976.3, 0.25),
  approach('Sabhyata Dwar', 'dwar', 875652128, 812.1, 0.36),
  approach('Ganga Riverfront', 'river', 1353366840, 868.7, 0.34),
  approach('Ashok Rajpath', 'rajpath', 998710414, 460.5, 0.31),
]
export type Options = {
  location: number
  night: boolean
  weather: 'Clear' | 'Rain' | 'Fog'
  manual: boolean
}
export function river(
  ctx: CanvasRenderingContext2D,
  X: (x: number) => number,
  Z: (z: number) => number,
  _scale: number,
) {
  ctx.beginPath()
  for (const [x, z] of data.channel) ctx.lineTo(X(x), Z(z + 19))
  for (let x = 2500; x >= -500; x -= 10) ctx.lineTo(X(x), Z(north(x)))
  ctx.closePath()
  ctx.fillStyle = '#237998'
  ctx.fill()
}
export class PatnaRoads {
  width = 2008
  depth = 1994
  nodes: Junction[] = []
  places: { name: string; id: number }[]
  constructor() {
    const ids = new Map<string, number>()
    const node = (x: number, z: number) => {
      const k = x + ',' + z
      if (!ids.has(k)) {
        ids.set(k, this.nodes.length)
        this.nodes.push({ x, z, id: this.nodes.length, links: [] })
      }
      return this.nodes[ids.get(k)!]
    }
    for (const [way, , line] of data.roads) {
      let a: Junction | undefined
      for (const [x, z] of line as number[][]) {
        const b = node(x, z)
        if (a && a !== b && !a.links.includes(b.id)) {
          a.links.push(b.id)
          b.links.push(a.id)
        }
        a = b
        // Subdivide the actual carriageway so a waypoint ends at the selected start.
        const p = locations.find((l) => l.way === way && l.startX === x)
        if (p) {
          const stop = node(p.x, p.z)
          b.links.push(stop.id)
          stop.links.push(b.id)
          a = stop
        }
      }
    }
    this.places = locations.map((p) => ({ name: p.name, id: this.nearest(p) }))
  }
  point(id: number) {
    return this.nodes[id]
  }
  nearest(p: Point) {
    let best = Infinity,
      id = 0
    for (const n of this.nodes) {
      const d = (n.x - p.x) ** 2 + (n.z - p.z) ** 2
      if (d < best) {
        best = d
        id = n.id
      }
    }
    return id
  }
  route(from: number, to: number) {
    const costs = this.nodes.map(() => Infinity),
      prev = new Map<number, number>(),
      queue = new Set([from])
    costs[from] = 0
    while (queue.size) {
      let best = -1
      for (const id of queue) if (best < 0 || costs[id] < costs[best]) best = id
      if (best === to) break
      queue.delete(best)
      for (const k of this.nodes[best].links) {
        const c = costs[best] + dist(this.nodes[best], this.nodes[k])
        if (c < costs[k]) {
          costs[k] = c
          prev.set(k, best)
          queue.add(k)
        }
      }
    }
    const path = [to]
    while (prev.has(path[0])) path.unshift(prev.get(path[0])!)
    return path
  }
}
export class StreetMap extends PatnaRoads {
  constructor(private district: District) {
    super()
  }
  road(p: Point) {
    return this.district.clearance(p.x, p.z)
  }
  ground(p: Point) {
    return this.district.ground(p.x, p.z)
  }
  blocked(p: Point) {
    return !!this.district.contact(p.x, p.z)
  }
  // Sweep the nose, cabin and tail at each 120 Hz step. Preserve tangential travel.
  move(p: Point, next: Point, yaw: number) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    let loss = 0
    for (let pass = 0; pass < 3; pass++) {
      let changed = false
      for (const k of [0, 1.22, -1.22]) {
        const hit = this.district.contact(next.x + k * s, next.z - k * c)
        if (!hit) continue
        const dx = next.x - p.x,
          dz = next.z - p.z
        const inward = -(dx * hit.x + dz * hit.z)
        if (inward <= 0) continue
        loss = Math.max(loss, inward / Math.max(0.00001, Math.hypot(dx, dz)))
        next.x += hit.x * inward
        next.z += hit.z * inward
        changed = true
      }
      if (!changed) break
    }
    Object.assign(p, next)
    return loss
  }
}
type Car = Point & {
  from: number
  to: number
  yaw: number
  speed: number
  cruise: number
  stop: boolean
}
export class DistrictTraffic {
  time = 0
  readonly done = false
  units: Car[] = []
  private rand = random(921)
  constructor(
    private map: StreetMap,
    spawn: Point,
  ) {
    for (let i = 0; i < 350 && this.units.length < 100; i++) {
      const a = map.nodes[Math.floor(this.rand() * map.nodes.length)]
      if (
        dist(a, spawn) < 65 ||
        this.units.some((v) => dist(a, v) < 15) ||
        !a.links.length
      )
        continue
      const b = map.point(a.links[0])
      this.units.push({
        x: a.x,
        z: a.z,
        from: a.id,
        to: b.id,
        yaw: angle(a, b),
        speed: 0,
        stop: false,
        cruise: 6 + this.rand() * 6,
      })
    }
  }
  update(dt: number, p: Point) {
    const scan =
      Math.floor(this.time * 15) !== Math.floor((this.time + dt) * 15)
    this.time += dt
    for (const u of this.units) {
      const b = this.map.point(u.to)
      const heading = angle(u, b),
        s = Math.sin(heading),
        c = -Math.cos(heading)
      const ahead = (v: Point) => {
        const x = v.x - u.x,
          z = v.z - u.z,
          d = x * s + z * c
        return d > 0 && d < 8 && Math.abs(x * c - z * s) < 2.1
      }
      if (scan)
        u.stop =
          ahead(p) ||
          this.units.some(
            (v) =>
              v !== u &&
              Math.abs(v.x - u.x) < 9 &&
              Math.abs(v.z - u.z) < 9 &&
              ahead(v) &&
              Math.cos(heading - v.yaw) > 0,
          )
      u.speed += clamp((u.stop ? 0 : u.cruise) - u.speed, -12 * dt, 2.6 * dt)
      u.yaw += delta(heading - u.yaw) * Math.min(1, dt * 7)
      const step = u.speed * dt
      if (dist(u, b) <= step + 0.02) {
        const exits = b.links.filter((i) => i !== u.from)
        u.to = exits[Math.floor(this.rand() * exits.length)] ?? u.from
        u.from = b.id
        u.x = b.x
        u.z = b.z
      } else {
        u.x += s * step
        u.z += c * step
      }
    }
  }
}
