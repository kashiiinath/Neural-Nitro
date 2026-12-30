import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { axis, length, setu, span, metro } from './routes'

// Authoring Y becomes local -Z on glTF export. The same station and
// lateral coordinates drive the deck, track, wheel contact and trains.
export async function railway(scene, q, kit) {
  const lib = (
    await new GLTFLoader().loadAsync(
      new URL('./setu.glb', import.meta.url).href,
    )
  ).scene
  const copy = (name, parent = scene) => {
    const obj = lib.getObjectByName(name).clone()
    obj.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true
    })
    parent.add(obj)
    return obj
  }
  const spans = []
  for (let i = 0; i <= 36; i++) {
    const [px, pz] = setu(i * span)
    kit.model('Caisson', lib, px, 0, pz, -axis)
    if (i === 36) break
    const [x, z] = setu(i * span + span / 2)
    const lod = new T.LOD()
    lod.autoUpdate = false
    lod.position.set(x, 0, z)
    lod.rotation.y = -axis
    lod.addLevel(copy('Truss', lod), 0)
    lod.addLevel(copy('TrussFar', lod), [85, 145, 230, 320][q])
    scene.add(lod)
    spans.push(lod)
  }
  // Separate rail approaches continue well beyond the road split.
  for (const end of [-1, 1])
    for (let i = 0; i < 10; i++) {
      const [x, z] = setu((end === 1 ? length : 0) + end * (i + 0.5) * span)
      kit.box(0x88877f, x, 4.98, z, 10.4, 1.43, span, -axis)
      for (const k of [-1, 1]) {
        for (const d of [-0.838, 0.838]) {
          const [a, b] = setu(
            (end === 1 ? length : 0) + end * (i + 0.5) * span,
            k * 2.34 + d,
          )
          kit.box(0x757575, a, 6, b, 0.12, 0.6, span, -axis)
        }
        for (let j = -1; j <= 1; j++) {
          const [a, b] = setu(
            (end === 1 ? length : 0) + end * ((i + 0.5) * span + j * 41),
            k * 2.34,
          )
          kit.box(0x777772, a, 1, b, 2.7, 6.6, 2.7, -axis)
          kit.box(0x474842, a, 12.4, b, 0.06, 0.06, 41, -axis)
        }
      }
    }
  const service = []
  for (const sign of [-1, 1]) {
    for (const start of [sign > 0 ? 250 : 1260, sign > 0 ? 3300 : 4120]) {
      const train = Array.from({ length: 10 }, (_, i) =>
        copy(i ? 'Coach' : 'Cab'),
      )
      service.push({ sign, start, train })
    }
  }
  const line = new T.CatmullRomCurve3(
    metro.map(([x, z]) => new T.Vector3(x, 10, z)),
  )
  line.arcLengthDivisions = 500
  const metres = line.getLength()
  const rapid = [copy('Metro'), copy('Metro'), copy('Metro')]
  for (let i = 0; i < metres; i += 24) {
    const p = line.getPointAt(i / metres),
      b = line.getPointAt(Math.min(1, (i + 24) / metres))
    const a = Math.atan2(b.x - p.x, b.z - p.z)
    kit.box(0xb3afa0, p.x, 4, p.z, 2.3, 8, 2.3, a)
    kit.box(0xa19d93, p.x, 8, p.z, 9, 1.3, 2.8, a)
    kit.box(
      0xc7beae,
      (b.x + p.x) / 2,
      9,
      (b.z + p.z) / 2,
      9,
      1.25,
      p.distanceTo(b) + 0.95,
      a,
    )
    for (let l of [-2, 2])
      for (let k of [-0.72, 0.72])
        kit.box(
          0x525960,
          (b.x + p.x) / 2 + (l + k) * Math.cos(a),
          9.8,
          (b.z + p.z) / 2 - (l + k) * Math.sin(a),
          0.12,
          0.4,
          p.distanceTo(b) + 0.15,
          a,
        )
  }
  const camera = new T.PerspectiveCamera()
  return (t, x, z) => {
    camera.position.set(x, 0, z)
    camera.updateMatrixWorld()
    for (const lod of spans) {
      lod.visible =
        Math.hypot(lod.position.x - x, lod.position.z - z) <
        [670, 850, 1150, 1450][q]
      if (lod.visible) lod.update(camera)
    }
    let distance = Infinity
    for (const { train, sign, start } of service) {
      const period = length + 2050
      const head =
        ((((start + sign * t * 22 + 1025) % period) + period) % period) - 1025
      for (let i = 0; i < train.length; i++) {
        const [a, b] = setu(head - sign * 22.5 * i, -sign * 2.34)
        const d = Math.hypot(a - x, b - z)
        distance = Math.min(distance, d)
        const coach = train[i]
        coach.visible = d < 950
        coach.position.set(a, 6.3, b)
        coach.rotation.y = -axis + (sign === 1 ? 0 : Math.PI)
      }
    }
    // Bhootnath – Zero Mile – terminal, reversing within the terminal platforms.
    const cycle = t % 560
    const forward = cycle < 280
    const run = forward ? cycle : 560 - cycle
    const station = 1324 / metres
    const ease = (u) => u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)
    const u =
      run <= 130
        ? station * ease(run / 130)
        : run < 145
          ? station
          : station + (1 - station) * ease(Math.min(1, (run - 145) / 130))
    rapid.forEach((coach, i) => {
      const k = (26 + (metres - 52) * u + 22.5 * (1 - i)) / metres
      const p = line.getPointAt(k),
        v = line.getTangentAt(k)
      coach.visible = Math.hypot(x - p.x, z - p.z) < 780
      coach.position.set(p.x + 2 * v.z, 10, p.z - 2 * v.x)
      coach.rotation.y = Math.atan2(-v.x, -v.z)
    })
    return distance
  }
}
