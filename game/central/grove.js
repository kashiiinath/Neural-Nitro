import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Branch silhouettes are drawn from bifurcating twigs, with separate sunlit
// and shaded leaf clusters. Keep the distribution independent of lot placement.
export function grove(add, texture, q) {
  let seed = 3181
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const plane = new T.PlaneGeometry()
  const bark = new T.MeshStandardMaterial({
    roughness: 0.97,
    map: texture(256, (c) => {
      c.fillStyle = '#655548'
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 3200; i++) {
        c.fillStyle = random() < 0.5 ? '#231b163b' : '#cabf9b36'
        c.fillRect(random() * 256, random() * 256, random() * 4, random() * 32)
      }
    }),
  })
  const species = [
    // canopy spread, height, leaflet length, foliage hue
    [1.2, 0.9, 1.1, 88],
    [0.76, 1.34, 1.9, 105],
    [1, 1.08, 0.78, 78],
  ]
  const models = species.map(([spread, height, leaf, hue]) => {
    const map = texture(q < 2 ? 512 : 1024, (ctx, size) => {
      ctx.scale(size / 1024, size / 1024)
      function sprig(x, y, a, d, level) {
        const u = x + Math.cos(a) * d,
          v = y + Math.sin(a) * d
        ctx.strokeStyle = '#504630'
        ctx.lineWidth = level * 1.55 + 0.8
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(u, v)
        ctx.stroke()
        if (level > 0) {
          for (let i = -1; i <= 1; i++)
            sprig(
              u,
              v,
              a + i * (0.35 + 0.65 * random()) + 0.24 * (random() - 0.5),
              d * (0.53 + 0.24 * random()),
              level - 1,
            )
        } else {
          const light = 14 + random() * 18 + (800 - v) * 0.012
          for (let k = 0; k < 21; k++) {
            const l = 5 + random() * 11
            ctx.fillStyle =
              'hsl(' +
              (hue + random() * 19 - 10) +
              ' 32% ' +
              (light + random() * 12 - 6) +
              '%)'
            ctx.beginPath()
            ctx.ellipse(
              u + random() * 91 - 45,
              v + random() * 85 - 41,
              l * leaf,
              l * 0.44,
              random() * 3,
              0,
              Math.PI * 2,
            )
            ctx.fill()
          }
        }
      }
      for (let i = 0; i < 8; i++)
        sprig(510, 536, i * 2.4, 119 + random() * 54, 4)
    })
    const leaves = new T.MeshStandardMaterial({
      map,
      alphaTest: 0.39,
      side: T.DoubleSide,
      roughness: 0.95,
      emissive: 0x0f1505,
    })
    const limbs = []
    const limb = (a, b, r) => {
      let v = b.clone().sub(a),
        mid = a.clone().lerp(b, 0.5)
      limbs.push(
        new T.CylinderGeometry(r * 0.61, r, v.length(), 7)
          .applyQuaternion(
            new T.Quaternion().setFromUnitVectors(
              new T.Vector3(0, 1, 0),
              v.normalize(),
            ),
          )
          .translate(...mid.toArray()),
      )
    }
    const top = new T.Vector3(0.12, 3.2, 0)
    limb(new T.Vector3(0, -0.25, 0), top, 0.31)
    for (let i = 0; i < 7; i++) {
      let a = i * 2.4
      const joint = new T.Vector3(
        Math.sin(a) * 1.13,
        4 + random(),
        Math.cos(a) * 1.13,
      )
      limb(top, joint, 0.145)
      for (let j of [-0.5, 0.5])
        limb(
          joint,
          new T.Vector3(
            Math.sin(a + j) * 2.3,
            6 + random(),
            Math.cos(a + j) * 2.3,
          ),
          0.073,
        )
    }
    return { spread, height, leaves, trunk: mergeGeometries(limbs) }
  })
  return function tree(x, z, s) {
    const { spread, height, leaves, trunk } = models[Math.floor(random() * 3)]
    const radius = s * spread,
      h = s * height,
      angle = random() * 6.28
    add(0xffffff, x, 0, z, radius, h, radius, angle, trunk, bark)
    for (let i = 0; i < (q === 0 ? 6 : 9); i++) {
      const a = i * 2.4 + angle,
        outer = i % 3 !== 1
      const b = outer ? 2.1 : 0.72,
        size = 4.4 + random() * 1.9
      add(
        outer ? 0xe4e1cb : 0xffffff,
        x + Math.sin(a) * b * radius,
        (outer ? 5.45 : 7.35) * h + random() * 0.75,
        z + Math.cos(a) * b * radius,
        size * radius,
        size * h,
        1,
        a + 0.5,
        plane,
        leaves,
      )
    }
  }
}
