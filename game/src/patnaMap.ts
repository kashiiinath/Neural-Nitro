import { grade } from '../central/terrain'
import { corridors, stops } from '../central/patna/routes'
import { rows } from '../central/patna/banks'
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
const coreLocations = [
  approach('Golghar', 'golghar', 998710412, 459.1, 0.76, true),
  approach('Gandhi Maidan', 'maidan', 28737151, 976.3, 0.25),
  approach('Sabhyata Dwar', 'dwar', 875652128, 812.1, 0.36),
  approach('Ganga Riverfront', 'river', 1353366840, 868.7, 0.34),
  approach('Ashok Rajpath', 'rajpath', 998710414, 460.5, 0.31),
]
export const locations = [
  ...coreLocations.map((l) => ({ ...l, y: grade(l.z) })),
  ...stops,
]
type LevelPoint = Point & { y?: number }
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
  for (const [x, , , z] of rows) ctx.lineTo(X(x), Z(z))
  for (let i = rows.length - 1; i >= 0; i--)
    ctx.lineTo(X(rows[i][0]), Z(rows[i][1]))
  ctx.closePath()
  ctx.fillStyle = '#237998'
  ctx.fill()
}
export class PatnaRoads {
  width = 16000
  depth = 15500
  center = { x: -2000, z: 250 }
  nodes: (Junction & { y: number; bridge?: boolean })[] = []
  places: { name: string; id: number }[]
  constructor() {
    const ids = new Map<string, number>()
    const node = (x: number, z: number, y = grade(z)) => {
      const k = x + ',' + z + ',' + y
      if (!ids.has(k)) {
        ids.set(k, this.nodes.length)
        this.nodes.push({ x, z, y, id: this.nodes.length, links: [] })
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
        const p = coreLocations.find((l) => l.way === way && l.startX === x)
        if (p) {
          const stop = node(p.x, p.z)
          b.links.push(stop.id)
          stop.links.push(b.id)
          a = stop
        }
      }
    }
    for (const { points, kind } of corridors) {
      let last: ReturnType<typeof node> | undefined
      for (const [x, z, y = 0] of points) {
        const b = node(x, z, y)
        if (kind === 'setu') b.bridge = true
        if (last && last !== b && !last.links.includes(b.id)) {
          last.links.push(b.id)
          b.links.push(last.id)
        }
        last = b
      }
    }
    this.places = locations.map((p) => ({ name: p.name, id: this.nearest(p) }))
  }
  point(id: number) {
    return this.nodes[id]
  }
  nearest(p: LevelPoint) {
    let best = Infinity,
      id = 0
    for (const n of this.nodes) {
      const d =
        (n.x - p.x) ** 2 +
        (n.z - p.z) ** 2 +
        (p.y === undefined ? 0 : ((p.y - n.y) * 5) ** 2)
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
  ground(p: LevelPoint) {
    return this.district.ground(p.x, p.z, p.y)
  }
  blocked(p: LevelPoint) {
    return !!this.district.contact(p.x, p.z, 0.94, p.y)
  }
  // Sweep the nose, cabin and tail at each 120 Hz step. Preserve tangential travel.
  move(p: LevelPoint, next: Point, yaw: number) {
    const s = Math.sin(yaw),
      c = Math.cos(yaw)
    let loss = 0
    for (let pass = 0; pass < 3; pass++) {
      let changed = false
      for (const k of [0, 1.22, -1.22]) {
        const hit = this.district.contact(
          next.x + k * s,
          next.z - k * c,
          0.94,
          p.y,
        )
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
    p.y = this.ground(p)
    return loss
  }
}
type Car = Point & {
  y: number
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
    const bridge = map.nodes.filter((n) => n.bridge)
    const candidates = [
      ...bridge.filter((_, i) => i % 4 === 2),
      ...map.nodes
        .filter((n) => n.x < 0 || n.x > 2008 || n.z > 1994)
        .filter((_, i) => i % 3 === 0),
    ]
    for (let i = 0; i < 600 && this.units.length < 176; i++) {
      const a =
        candidates[i] ?? map.nodes[Math.floor(this.rand() * map.nodes.length)]
      if (
        dist(a, spawn) < 65 ||
        this.units.some((v) => dist(a, v) < 15) ||
        !a.links.length
      )
        continue
      const b = map.point(a.links[i % a.links.length])
      this.units.push({
        x: a.x,
        z: a.z,
        y: a.y,
        from: a.id,
        to: b.id,
        yaw: angle(a, b),
        speed: 0,
        stop: false,
        cruise: (a.bridge ? 14 : 6) + this.rand() * 6,
      })
    }
  }
  update(dt: number, p: Point) {
    const scan =
      Math.floor(this.time * 15) !== Math.floor((this.time + dt) * 15)
    this.time += dt
    for (const u of this.units) {
      const node = this.map.point(u.to),
        from = this.map.point(u.from)
      const dir = angle(from, node)
      const b =
        node.bridge && from.bridge
          ? {
              x: node.x - 2.36 * Math.cos(dir),
              z: node.z - 2.36 * Math.sin(dir),
            }
          : node
      u.y =
        node.y + (from.y - node.y) * Math.min(1, dist(u, b) / dist(from, node))
      const heading = angle(u, b),
        s = Math.sin(heading),
        c = -Math.cos(heading)
      const ahead = (v: Point) => {
        const x = v.x - u.x,
          z = v.z - u.z,
          d = x * s + z * c
        return d > 0 && d < 8 && Math.abs(x * c - z * s) < 2.1
      }
      if (scan) {
        const local = dist(u, p) < 300
        const phase = (this.time + (Math.sin(heading) > 0 ? 0 : 15)) % 30
        const signal =
          phase >= 12 &&
          dist(u, b) < 16 &&
          ((b.x === -1792 && b.z === 2315) ||
            (b.x === -2394 && b.z === 2689) ||
            (b.x === -1534 && b.z === 2786) ||
            (b.x === 2341 && b.z === 928) ||
            (b.x === 3655 && b.z === 1226))
        u.stop =
          signal ||
          (local &&
            (ahead(p) ||
              this.units.some(
                (v) =>
                  v !== u &&
                  Math.abs(v.x - u.x) < 9 &&
                  Math.abs(v.z - u.z) < 9 &&
                  ahead(v) &&
                  Math.cos(heading - v.yaw) > 0,
              )))
      }
      u.speed += clamp((u.stop ? 0 : u.cruise) - u.speed, -12 * dt, 2.6 * dt)
      u.yaw += delta(heading - u.yaw) * Math.min(1, dt * 7)
      const step = u.speed * dt
      if (dist(u, b) <= step + 0.02) {
        const exits = node.links.filter((i) => i !== u.from)
        u.to = exits[Math.floor(this.rand() * exits.length)] ?? u.from
        u.from = node.id
        u.x = b.x
        u.z = b.z
      } else {
        u.x += s * step
        u.z += c * step
      }
    }
  }
}
