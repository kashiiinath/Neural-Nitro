import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// Poly Haven Tree Small 02 material scans. Original crowns, limbs and UV cutouts.
export async function trees(q, add) {
  const loader = new T.TextureLoader()
  const [bark, normal, arm, leaves, mask] = await Promise.all(
    [
      'branch_diff',
      'branch_nor_gl',
      'branch_arm',
      'leaves_diff',
      'leaves_alpha',
    ].map((n) => loader.loadAsync(new URL(`./${n}.jpg`, import.meta.url).href)),
  )
  bark.colorSpace = leaves.colorSpace = T.SRGBColorSpace
  for (let t of [bark, normal, arm]) t.wrapT = t.wrapS = T.RepeatWrapping
  const wood = new T.MeshStandardMaterial({
    map: bark,
    normalMap: normal,
    roughnessMap: arm,
    aoMap: arm,
    normalScale: new T.Vector2(0.62, 0.62),
  })
  const leaf = new T.MeshStandardMaterial({
    map: leaves,
    alphaMap: mask,
    side: T.DoubleSide,
    alphaTest: 0.37,
    roughness: 0.92,
    emissive: 0x131907,
  })
  let seed = 330
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const { sin, cos, PI } = Math
  const forms = []
  for (let form = 0; form < 4; form++) {
    const parts = [],
      positions = [],
      uv = [],
      indices = [],
      colors = []
    function taper(a, b, r, t) {
      const axis = b.clone().sub(a)
      const cylinder = new T.CylinderGeometry(t, r, axis.length(), 6, 1, true)
      cylinder.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          axis.normalize(),
        ),
      )
      cylinder.translate(...a.clone().lerp(b, 0.5).toArray())
      parts.push(cylinder)
    }
    // Each leaf fan uses a narrow UV island of the scan. Vary tilt and roll,
    // keeping the canopy open enough for moving patterns of light on the street.
    function fan(center, a, w, m) {
      const basis = new T.Euler(next() * 1.65 - 1, a, next() * 2 - 1)
      const base = positions.length / 3
      for (const [x, y] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = new T.Vector3(x * w * 0.46, y * w * 0.71, 0.09 * x * y)
          .applyEuler(basis)
          .add(center)
        positions.push(...p.toArray())
        uv.push(x > 0 ? 0.411 : 0.003, y > 0 ? 0.985 : 0.025)
        colors.push(m, m, 0.87 * m)
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
    const origin = new T.Vector3(0, -0.18, 0),
      fork = new T.Vector3(
        0.25 - next() * 0.5,
        2.35 + form * 0.33,
        0.28 - next() * 0.55,
      )
    taper(origin, fork, 0.34, 0.226)
    for (let k = 0; k < 7; k++) {
      const a = k * 2.39
      taper(
        new T.Vector3(0.65 * sin(a), -0.1, 0.65 * cos(a)),
        origin.clone().setY(0.62),
        0.1,
        0.19,
      )
    }
    for (let i = 0; i < 11; i++) {
      const a = i * 2.39 + next() * 0.7,
        r = 1 + next() * 0.72
      const elbow = fork
        .clone()
        .add(new T.Vector3(r * sin(a), 1.4 + next() * 1.6, r * cos(a)))
      taper(fork, elbow, 0.17, 0.094)
      for (let j = -1; j <= 1; j++) {
        const t = a + j * 0.72,
          reach = 1 + next() * 1.4
        const end = elbow
          .clone()
          .add(
            new T.Vector3(reach * sin(t), 0.8 + next() * 2.45, reach * cos(t)),
          )
        taper(elbow, end, 0.099, 0.027)
        for (let k = 0; k < (q > 2 ? 11 : q ? 8 : 5); k++) {
          const theta = k * 2.4 + i,
            jitter = 0.24 + next() * 1.17
          const p = end
            .clone()
            .add(
              new T.Vector3(
                sin(theta) * jitter,
                next() * 1.75 - 0.62,
                cos(theta) * jitter,
              ),
            )
          if (k % 4 === 1) taper(end, p, 0.031, 0.009)
          fan(p, theta, 1.34 + next() * 0.87, 0.72 + next() * 0.55)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    leaf.vertexColors = true
    forms.push([mergeGeometries(parts), g])
  }
  return (x, z, s = 1) => {
    const i = Math.floor(next() * 4),
      a = next() * PI * 2,
      [limbs, crown] = forms[i]
    const w = s * [1.13, 0.98, 0.82, 0.63][i],
      h = s * [0.92, 1.17, 1.33, 1.28][i]
    add(0xfbeedf, x, 0.12, z, w, h, w, a, limbs, wood)
    add(
      [0xe1d994, 0xb1c39b, 0xe0d88c, 0xb2c296][i],
      x,
      0.12,
      z,
      w,
      h,
      w,
      a,
      crown,
      leaf,
    )
  }
}
