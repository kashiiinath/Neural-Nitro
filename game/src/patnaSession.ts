import { bank } from '../central/patna/banks'
import { SandTrail } from './patnaSand'
import { StreetSmoke } from './raceEffects'
import * as T from 'three'
import { angle, clamp, delta, dist, type Point } from './network'
import {
  StreetMap,
  DistrictTraffic,
  locations,
  river,
  type Options,
} from './patnaMap'
import type { PatnaScene } from './patnaScene'
import { streetCar, vehicle } from './garage'
import { TOP_KPH } from './physics'
import { motor } from './motorpool'
import type { PlayerCarPhysics, InputState, TransmissionMode } from './physics'
import type { SpeedwayTrack } from './track'
import type { ArcadeAudio } from './audio'
import { drivingSound } from './drivingSound'
import { displaySpeed, speedUnit } from './units'

// Moving tangent frame. The existing physics solver owns the powertrain,
// tyre load, transmission, slip and low-speed bicycle model. Streets own
// the global transform, grade, collisions and unrestricted heading.
const flat = {
  pos: new T.Vector3(),
  right: new T.Vector3(1, 0, 0),
  up: new T.Vector3(0, 1, 0),
  tangent: new T.Vector3(0, 0, -1),
  curvature: 0,
  bank: 0,
}
const frame = {
  direction: 1,
  totalLength: Infinity,
  checkpointS: Infinity,
  sampleAt: () => flat,
  wrapS: (s: number) => s,
  wallAt: () => 1e8,
  halfWidthAt: () => 1e8,
}

export class PatnaSession {
  readonly police = false
  readonly map: StreetMap
  traffic!: DistrictTraffic
  readonly pos: Point & { y?: number }
  private sand: SandTrail
  private hornAt = -30
  private ambienceAt = 0
  private readonly tyreSmoke: StreetSmoke
  readonly visual: ReturnType<typeof streetCar>
  readonly vehicles: ReturnType<typeof motor>[]
  readonly camera = new T.PerspectiveCamera(62, 1, 0.09, 4800)
  readonly hud = document.createElement('section')
  readonly atlas = document.createElement('canvas')
  private readout = document.createElement('div')
  private status = document.createElement('div')
  private nav = document.createElement('button')
  private destination = -1
  private path: number[] = []
  private lastNode = -1
  private expanded = false
  private accumulator = 0
  private timer = 0
  private soundDelay = 0
  private road: SpeedwayTrack
  private steerCam = 0
  private heading = 0
  private point = new T.Vector3()
  private slots = new Map<number, number>()
  private colors = [0x617684, 0x882725, 0xb7bbb0, 0x405969, 0xece3d2, 0x546241]
  private rolls = new Float64Array(9)
  private started = false

  private view = 'drive'
  private keys = new Set<string>()
  private tools = document.createElement('button')
  private readonly scene: T.Scene
  constructor(
    private world: PatnaScene,
    readonly options: Options,
    readonly choice: number,
    readonly player: PlayerCarPhysics,
    private readonly gear: TransmissionMode,
    readonly audio: ArcadeAudio,
  ) {
    const m = (this.map = new StreetMap(world.district))
    this.scene = world.district.scene
    const spawn = locations[options.location]
    this.sand = new SandTrail(world.district)
    this.pos = { x: spawn.x, z: spawn.z, y: spawn.y }
    if (m.blocked(this.pos)) throw new Error('Unavailable approach')

    this.road = { ...frame, tunnelShade: () => 0 } as unknown as SpeedwayTrack
    this.visual = streetCar(choice)
    this.scene.add(this.visual.root)
    this.tyreSmoke = new StreetSmoke(
      this.scene,
      this.visual.wheels,
      world.district.ground,
    )
    this.restart()
    this.vehicles = Array.from({ length: this.rolls.length }, (_, i) => {
      const car = motor([1, 4, 3][i % 3], this.colors[i % 6])
      this.scene.add(car.root)
      return car
    })
    this.hud.dataset.map = 'central'
    this.hud.dataset.mode = 'roam'
    this.hud.dataset.tier = world.district.tier
    this.hud.id = 'road-session'
    this.hud.dataset.vehicle = vehicle(choice).name
    this.hud.dataset.players = '1'
    this.hud.dataset.population = String(this.traffic.units.length)
    this.status.className = 'road-status'
    this.readout.className = 'road-speed'
    this.nav.className = 'road-nav'
    this.nav.textContent = 'Choose destination'
    this.atlas.width = this.atlas.height = 640
    this.atlas.setAttribute('aria-label', 'Expand map or select a destination')
    this.nav.onclick = () => this.toggleMap()
    this.atlas.onclick = (e) => {
      if (!this.expanded) return this.toggleMap()
      const r = this.atlas.getBoundingClientRect(),
        s = this.scale
      const p = {
        x:
          ((e.clientX - r.left - r.width / 2) * 640) / r.width / s + m.center.x,
        z:
          ((e.clientY - r.top - r.height / 2) * 640) / r.height / s +
          m.center.z,
      }
      this.route(m.nearest(p))
      this.toggleMap()
    }
    const places = document.createElement('div')
    places.className = 'road-places'
    for (const site of [...m.places, { name: 'Clear route', id: -1 }]) {
      const b = document.createElement('button')
      b.textContent = site.name
      b.onclick = () => {
        this.route(site.id)
        this.toggleMap()
      }
      places.append(b)
    }

    this.tools.className = 'patna-tools'
    this.tools.textContent = 'F6 Free cam  /  F7 Aerial'
    this.tools.onclick = () =>
      this.switchCamera(
        this.view === 'drive'
          ? 'free'
          : this.view === 'free'
            ? 'aerial'
            : 'drive',
      )
    this.hud.append(
      this.tools,
      this.atlas,
      this.status,
      this.readout,
      this.nav,
      places,
    )
    document.getElementById('app')!.append(this.hud)
    document.querySelector('.pit-menu header span')!.textContent = 'Patna'
    window.addEventListener('keyup', this.release)
    window.addEventListener('blur', this.clear)
  }
  private release = (e: KeyboardEvent) => {
    this.keys.delete(e.code)
  }
  private clear = () => this.keys.clear()
  private switchCamera(view: string) {
    this.view = view
    this.keys.clear()
    this.tools.textContent =
      view === 'drive'
        ? 'F6 Free cam  /  F7 Aerial'
        : view === 'free'
          ? 'WASD · Arrows · Q/E   /   F6 Drive'
          : 'F7 Drive'
    if (view === 'free') {
      const boat = this.world.district.skiff
      if (this.boating) {
        this.camera.position.set(boat.x, 4, boat.z)
        this.camera.rotation.set(-0.16, -boat.yaw, 0, 'YXZ')
        return
      }
      this.camera.position.set(
        this.pos.x,
        6 + this.map.ground(this.pos),
        this.pos.z,
      )
      this.camera.rotation.set(-0.16, -this.heading, 0, 'YXZ')
    }
  }
  key(code: string, repeat: boolean) {
    if (
      code === 'KeyB' &&
      this.view === 'drive' &&
      !this.mapOpen &&
      (this.boating ? this.canLand : this.atGhat)
    ) {
      if (!repeat) {
        this.boating = !this.boating
        this.timer = 0
        this.player.speed = 0
        Object.assign(this.world.district.skiff, this.mooring, {
          yaw: 0,
          speed: 0,
        })
      }
      return true
    }
    if (code === 'F6' || code === 'F7') {
      const mode = code === 'F6' ? 'free' : 'aerial'
      if (!repeat) this.switchCamera(this.view === mode ? 'drive' : mode)
      return true
    }
    if (this.view !== 'drive' && code !== 'Escape' && code !== 'KeyN') {
      this.keys.add(code)
      return true
    }
    return false
  }
  restart() {
    this.boating = false
    Object.assign(this.world.district.skiff, this.mooring, { yaw: 0, speed: 0 })
    const spawn = locations[this.options.location]
    this.pos.x = spawn.x
    this.pos.z = spawn.z
    this.pos.y = spawn.y
    this.sand.reset()
    this.heading = this.steerCam = spawn.heading
    this.tyreSmoke.reset()
    this.slots.clear()
    this.traffic = new DistrictTraffic(this.map, spawn)
    this.player.resetForRollingStart(this.road, this.gear, 0)
    this.player.setPracticeLaunch(this.road, 0, 0)
    this.player.lap = this.player.totalLaps = 0
    this.accumulator = 0
    this.switchCamera('drive')
    this.route(-1)
    if (this.mapOpen) this.toggleMap()
  }
  private get scale() {
    return 565 / Math.max(this.map.width, this.map.depth)
  }
  toggleMap() {
    this.expanded = !this.expanded
    this.hud.classList.toggle('expanded', this.expanded)
    this.timer = 0
  }
  get mapOpen() {
    return this.expanded
  }
  route(id: number) {
    this.destination = id
    this.lastNode = -1
    this.timer = 0
  }
  private drawMap() {
    const m = this.map,
      p = this.boating ? this.world.district.skiff : this.pos,
      full = this.expanded,
      s = full ? this.scale : 0.86
    const ox = full ? m.center.x : p.x,
      oz = full ? m.center.z : p.z
    const ctx = this.atlas.getContext('2d')!
    ctx.fillStyle = '#0c151c'
    ctx.fillRect(0, 0, 640, 640)
    const X = (x: number) => 320 + (x - ox) * s,
      Z = (z: number) => 320 + (z - oz) * s

    river(ctx, X, Z, s)
    const start = m.nearest(p)
    if (start !== this.lastNode) {
      this.lastNode = start
      this.path = this.destination < 0 ? [] : m.route(start, this.destination)
    }
    if (this.destination >= 0 && dist(p, m.point(this.destination)) < 18) {
      this.destination = -1
      this.path = []
    }
    function edge(a: number, b: number) {
      const A = m.nodes[a],
        B = m.nodes[b]

      ctx.moveTo(X(A.x), Z(A.z))
      ctx.lineTo(X(B.x), Z(B.z))
    }
    ctx.beginPath()
    for (const n of m.nodes)
      for (const k of n.links) if (n.id < k) edge(n.id, k)
    ctx.lineWidth = full ? 2 : 13
    ctx.strokeStyle = '#7a8d98'
    ctx.stroke()
    ctx.beginPath()
    let metres = 0
    for (let i = 1; i < this.path.length; i++) {
      edge(this.path[i - 1], this.path[i])
      metres += dist(m.nodes[this.path[i - 1]], m.nodes[this.path[i]])
    }
    ctx.lineWidth = full ? 5 : 11
    ctx.strokeStyle = '#ff6526'
    ctx.stroke()
    const dot = (q: Point, col: string, r: number) => {
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.arc(X(q.x), Z(q.z), r, 0, 7)
      ctx.fill()
    }
    for (const site of m.places) {
      const v = m.point(site.id)
      dot(v, '#ffd577', full ? 5 : 9)
      ctx.fillStyle = '#fff'
      ctx.font = full ? 'bold 13px Arial' : 'bold 28px Arial'
      if (
        (!full && dist(v, p) < 230) ||
        (full && this.destination === site.id)
      ) {
        const left = site.name === 'Golghar'
        ctx.textAlign = left ? 'right' : 'left'
        ctx.fillText(
          site.name,
          left ? X(v.x) - 8 : Math.min(515, X(v.x) + 8),
          Z(v.z) - 8,
        )
      }
    }
    if (!full) for (const u of this.traffic.units) dot(u, '#9fd9e6', 5)
    let guidance = ''
    if (this.destination >= 0) {
      const goal = m.point(this.destination)
      dot(goal, '#ff6526', full ? 9 : 19)
      const base = m.point(start),
        out = m.point(this.path[1] ?? this.destination)
      const fromNode = dist(p, base),
        along =
          (p.x - base.x) * (out.x - base.x) + (p.z - base.z) * (out.z - base.z)
      const follow = fromNode < 32 || along > fromNode * dist(base, out) * 0.64
      const next = follow ? out : base
      metres += follow ? dist(p, out) - dist(base, out) : fromNode
      const turn = delta(angle(p, next) - this.heading)
      guidance =
        (Math.abs(turn) < 0.55
          ? 'Ahead'
          : Math.abs(turn) > 2.5
            ? 'Turn back'
            : turn < 0
              ? 'Left'
              : 'Right') +
        ' / ' +
        (metres / 1000).toFixed(1) +
        ' km'
    }
    ctx.save()
    if (this.boating) dot(this.mooring, '#ffbb41', full ? 6 : 13)
    ctx.translate(X(p.x), Z(p.z))
    ctx.rotate(this.boating ? this.world.district.skiff.yaw : this.heading)
    const r = full ? 10 : 29
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(0, -r)
    ctx.lineTo(r * 0.72, r)
    ctx.lineTo(0, r * 0.6)
    ctx.lineTo(-r * 0.72, r)
    ctx.fill()
    ctx.restore()
    this.nav.textContent = full ? 'Close map' : guidance || 'Map / Set waypoint'
  }
  tick(dt: number, input: InputState) {
    const p = this.player,
      q = this.pos,
      spec = vehicle(this.choice),
      a = this.traffic
    if (a.done) return
    if (this.boating) {
      const w = this.world.district,
        b = w.skiff
      const steer = input.steerAxis ?? +input.right - +input.left
      b.yaw += steer * dt * 0.88
      const target = input.brake ? -3 : input.throttle ? 8 : 0
      b.speed += (target - b.speed) * (1 - Math.exp(-dt * 1.3))
      const x = b.x + Math.sin(b.yaw) * dt * b.speed,
        z = b.z - Math.cos(b.yaw) * dt * b.speed
      if (w.navigable(x, z)) Object.assign(b, { x, z })
      else b.speed = 0
      a.update(dt, q)
      return
    }
    const speed = p.speed
    p.lateral = 0
    if (!p.spinning) p.heading = 0
    const prev = p.wheelDistance
    const events = p.update(dt, input, this.road, false, 0)
    if (events.perfectShift) this.audio.playPerfectShift(p.gear)
    const ds = p.wheelDistance - prev

    const accel =
      (p.speed - speed) *
      (p.speed > speed ? spec.drive : input.brake ? spec.brake : 1)
    p.speed = clamp(
      speed + accel,
      0,
      (this.choice < 0 ? TOP_KPH[this.gear] : spec.top) / 3.6,
    )
    if (!p.spinning) {
      const turn = p.maneuvering
        ? -p.heading
        : ds *
          clamp(
            Math.tan(p.steerInput * 0.45) / 2.85,
            -34 / (p.speed * p.speed + 100),
            34 / (p.speed * p.speed + 100),
          )
      this.heading = delta(this.heading + turn * spec.turn)
      p.heading = 0
    }
    const slip = p.maneuvering ? 0 : p.lateralVel * dt * 0.15
    const sin = Math.sin(this.heading),
      cos = Math.cos(this.heading)
    const next = {
      x: q.x + ds * sin + slip * cos,
      z: q.z - ds * cos + slip * sin,
    }
    this.soundDelay -= dt
    if (this.world.district.sand(q.x, q.z))
      p.speed *= Math.exp(-dt * (0.16 + p.speed * 0.008))
    const impact = this.map.move(q, next, this.heading)
    if (impact > 0) {
      if (speed * impact > 5 && this.soundDelay <= 0) {
        this.audio.playCollision(Math.min(1, (speed * impact) / 52), 'contact')
        this.soundDelay = 0.35
      }
      p.speed *= impact > 0.93 ? 0 : 1 - impact * impact
      p.lateralVel = 0
    }

    a.update(dt, q)
    for (const id of this.slots.values()) {
      const u = a.units[id]
      if (!u) continue
      const gap = dist(q, u)
      if (gap > 4.7 || Math.abs(u.y - (q.y ?? 0)) > 2.5) continue
      const side = (q.x - u.x) * cos + (q.z - u.z) * sin
      if (Math.abs(side) > 2.1) continue
      const behind = (q.x - u.x) * sin - (q.z - u.z) * cos > 0
      if (!behind && speed > u.speed) p.speed = Math.max(0, u.speed * 0.82)
      const push = {
        x: q.x + Math.sign(side || 1) * cos * dt * 5,
        z: q.z + Math.sign(side || 1) * sin * dt * 5,
      }
      this.map.move(q, push, this.heading)
      if (this.soundDelay <= 0 && Math.abs(speed - u.speed) > 4) {
        this.audio.playCollision(0.35, 'contact')
        this.soundDelay = 0.45
      }
    }

    this.tyreSmoke.update(dt, p, q, this.heading)
  }
  run(
    elapsed: number,
    read: () => InputState,
    camera: number,
    back: boolean,
    renderer: T.WebGLRenderer,
  ) {
    if (this.view === 'drive' && !this.mapOpen) this.accumulator += elapsed
    while (this.accumulator >= 1 / 120) {
      this.tick(1 / 120, read())
      this.accumulator -= 1 / 120
    }
    this.render(renderer, camera, back, elapsed)
  }
  render(renderer: T.WebGLRenderer, mode: number, back = false, elapsed = 0) {
    const p = this.player,
      a = this.traffic,
      q = this.pos,
      cam = this.camera,
      y = this.map.ground(q)

    cam.aspect =
      renderer.domElement.clientWidth / renderer.domElement.clientHeight
    const yaw = this.heading - p.bodyYaw
    const place = (
      car: Pick<typeof this.visual, 'root'>,
      v: Point & { y?: number },
      dir: number,
    ) => {
      const sample = (k: number) =>
        this.map.ground({
          y: v.y,
          x: v.x + k * Math.sin(dir),
          z: v.z - k * Math.cos(dir),
        })
      const front = sample(1.4),
        rear = sample(-1.4)
      const target = (front + rear) * 0.5 + 0.02
      const old = car.root.position.y
      const height =
        Math.abs(target - old) > 0.35
          ? target
          : old + (target - old) * (1 - Math.exp(-elapsed * 22))
      car.root.position.set(v.x, height, v.z)
      car.root.rotation.set(Math.atan2(front - rear, 2.8), -dir, 0, 'YXZ')
    }
    place(this.visual, q, yaw)
    this.sand.update(q.x, q.z, yaw, elapsed)
    this.visual.root.visible = this.view !== 'drive' || (mode < 2 && !back)
    this.visual.drive(
      p.wheelDistance,
      p.wheelAngle,
      this.lastBrake > 0.05 && !p.reversing,
    )
    {
      const nearest = a.units
        .map((v, i) => ({ i, d: dist(q, v) }))
        .filter((v) => v.d < 230)
        .sort((u, v) => u.d - v.d)
        .slice(0, this.vehicles.length)
      for (const [slot, id] of this.slots)
        if (!nearest.some((v) => v.i === id)) this.slots.delete(slot)
      const active = new Set(this.slots.values())
      for (const { i } of nearest)
        if (!active.has(i)) {
          let slot = 0
          while (this.slots.has(slot)) slot++
          this.slots.set(slot, i)
        }
    }
    this.vehicles.forEach((car, i) => {
      const v = a.units[this.slots.get(i) ?? -1]
      car.root.visible = !!v && dist(v, q) < 230
      if (!car.root.visible) return
      place(car, v, v.yaw)
      // Keep the base wheel at distance, skip the separate spoke and rotor draws.
      const close = dist(v, q) < 85
      for (const wheel of car.wheels) wheel.children[0].visible = close
      this.rolls[i] += v.speed * elapsed

      car.drive(this.rolls[i], 0, v.speed < 3)
    })
    const boat = this.world.district.skiff
    if (this.view === 'drive' && this.boating) {
      cam.position.set(
        boat.x - 11 * Math.sin(boat.yaw),
        2.6,
        boat.z + 11 * Math.cos(boat.yaw),
      )
      cam.lookAt(
        boat.x + 6 * Math.sin(boat.yaw),
        -1.2,
        boat.z - 6 * Math.cos(boat.yaw),
      )
    } else if (this.view === 'drive') {
      this.steerCam +=
        delta(this.heading - this.steerCam) * (1 - Math.exp(-elapsed * 9))
      const dir = (mode < 2 ? this.steerCam : yaw) + (back ? Math.PI : 0)
      const d = back ? -2.6 : [7.4, 10, -2.6, -1.53][mode],
        height = back ? 1.55 : [3.2, 4.6, 0.9, 1.27][mode]
      let gap = d
      while (
        gap > 1 &&
        this.map.blocked({
          y: q.y,
          x: q.x - Math.sin(dir) * gap,
          z: q.z + Math.cos(dir) * gap,
        })
      )
        gap -= 0.6
      const cx = q.x - Math.sin(dir) * gap,
        cz = q.z + Math.cos(dir) * gap
      cam.position.set(cx, height + y, cz)
      cam.lookAt(
        this.point.set(
          q.x + Math.sin(dir) * 12,
          y + 1.04,
          q.z - Math.cos(dir) * 12,
        ),
      )
    } else if (this.view === 'aerial') {
      cam.position.set(q.x, Math.max(1600, 1600 / cam.aspect), q.z + 0.01)
      cam.lookAt(q.x, 0, q.z)
    } else {
      const key = (s: string) => +this.keys.has(s)
      const speed = elapsed * (key('ShiftLeft') ? 100 : 25)
      cam.rotation.y += (key('ArrowLeft') - key('ArrowRight')) * elapsed * 1.5
      cam.rotation.x = clamp(
        cam.rotation.x + (key('ArrowUp') - key('ArrowDown')) * elapsed * 1.5,
        -1.56,
        1.56,
      )
      cam.translateZ((key('KeyS') - key('KeyW')) * speed)
      cam.translateX((key('KeyD') - key('KeyA')) * speed)
      cam.position.y = clamp(
        cam.position.y + (key('KeyE') - key('KeyQ')) * speed,
        1,
        1300,
      )
    }

    cam.fov = cam.aspect < 1 ? 77 : 61
    cam.updateProjectionMatrix()

    this.world.update(
      (this.clock += elapsed),
      cam,
      q.x,
      q.z,
      this.heading,
      this.view === 'aerial' || cam.position.y > 200,
      elapsed,
      q.y,
    )
    if (this.clock >= this.ambienceAt) {
      this.ambienceAt = this.clock + 1.7
      const station = clamp(1 - Math.hypot(q.x - 260, q.z - 2656) / 255, 0, 1)
      const river = clamp(1 - Math.abs(q.z - bank(q.x)) / 200, 0, 1)
      this.audio.patnaAmbience(station, river, 1 - river)
    }
    if (
      this.world.district.trafficState.trainDistance < 120 &&
      this.clock > this.hornAt + 20
    ) {
      this.audio.trainHorn(2, 1)
      this.hornAt = this.clock
    }
    renderer.render(this.scene, cam)
    drivingSound(this.audio, p, this.road, p.gasAmount, this.lastBrake)
    this.timer -= elapsed
    if (this.timer <= 0) {
      this.timer = 0.12
      this.drawMap()
      this.readout.innerHTML =
        '<small>' +
        vehicle(this.choice).name +
        '</small><strong>' +
        displaySpeed(p.speed) +
        '</strong> ' +
        speedUnit() +
        ' <b>' +
        (p.reversing ? 'R' : p.gear) +
        '</b>'

      const closest = locations.reduce((best, n) =>
        dist(q, n) < dist(q, best) ? n : best,
      )
      this.status.textContent =
        (this.world.district.sand(q.x, q.z) ? 'Sand / ' : '') +
        (dist(q, closest) < 360 ? closest.name : 'Patna') +
        '   /   ' +
        (this.scene.backgroundIntensity < 0.14 ? 'Night' : 'Day') +
        ' · ' +
        this.options.weather
      if (this.boating) {
        this.status.textContent = this.canLand
          ? 'Gandhi Ghat / B to disembark'
          : 'Ganga / Return to Gandhi Ghat'
        this.readout.textContent =
          'Boat / ' + Math.round(3.6 * Math.abs(boat.speed)) + ' km/h'
        if (!this.expanded)
          this.nav.textContent =
            'Dock / ' + Math.round(dist(boat, this.mooring)) + ' m'
      } else if (this.atGhat && this.view === 'drive')
        this.status.textContent = 'Gandhi Ghat / B to board'
      if (!this.started) {
        this.hud.dataset.ready = 'true'
        this.started = true
      }
    }
  }
  private boating = false
  private readonly mooring = { x: 3732, z: bank(3738) - 11 }
  private get atGhat() {
    return (
      Math.hypot(this.pos.x - 3738, this.pos.z - 714) < 32 &&
      this.player.speed < 1.5
    )
  }
  private get canLand() {
    const b = this.world.district.skiff
    return dist(b, this.mooring) < 16 && Math.abs(b.speed) < 2
  }
  private clock = 0
  lastBrake = 0
  exit = () => {}
  dispose() {
    Object.assign(this.world.district.skiff, this.mooring, { yaw: 0, speed: 0 })
    this.sand.dispose()
    this.tyreSmoke.dispose()
    window.removeEventListener('keyup', this.release)
    window.removeEventListener('blur', this.clear)
    this.hud.remove()
    for (const car of [this.visual, ...this.vehicles]) {
      car.root.removeFromParent()
      car.dispose()
    }
    this.world.dispose()
  }
}
