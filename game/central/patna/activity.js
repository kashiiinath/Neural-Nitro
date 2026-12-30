import { bank } from './banks'
import * as T from 'three'

export function activity(scene, kit, roads, env, plant, solids) {
  const { box } = kit
  const { sin, hypot } = Math
  // Model foot traffic only in the promenade, forecourt and park paths.
  const mesh = new T.InstancedMesh(
    new T.CapsuleGeometry(0.5, 1, 3, 7),
    new T.MeshStandardMaterial(),
    512,
  )
  mesh.frustumCulled = false
  mesh.castShadow = true
  scene.add(mesh)
  const people = []
  const obj = new T.Object3D()
  for (const [x, z, w, n] of [
    [3738, 704, 36, 14],
    [260, 2628, 43, 15],
    [-3467, 2722, 13, 5],
    [-2120, 3123, 12, 5],
    [-9340, 7205, 26, 6],
    [2410, 865, 23, 5],
  ]) {
    for (let i = 0; i < n; i++)
      people.push({
        x,
        z: z + ((i % 3) - 1) * 0.83,
        w,
        offset: i * 17.2,
        speed: 0.75 + 0.13 * (i % 6),
        shirt: [0x9e3023, 0xefb24b, 0x386580, 0xe9e0cc, 0x246559, 0x995878][
          i % 6
        ],
      })
  }
  const poles = []
  for (const [x, z] of [
    [-1792, 2315],
    [-2394, 2689],
    [-1534, 2786],
    [2341, 928],
    [3655, 1226],
  ]) {
    for (const k of [-1, 1]) {
      box(0x38393a, x + k * 13, 2.4, z + 13, 0.15, 4.8, 0.15)
      box(0x323334, x + k * 13, 4.3, z + 13, 0.54, 1.45, 0.46)
      for (let i = 0; i < 3; i++) {
        const bulb = new T.Mesh(
          new T.SphereGeometry(0.17, 8, 6),
          new T.MeshBasicMaterial(),
        )
        bulb.position.set(x + k * 13, 4.73 - i * 0.42, z + 13.25)
        scene.add(bulb)
        poles.push({ bulb, i, k })
      }
    }
  }
  // Set back a second row of housing from the frontage. Randomness is
  // deterministic and independent of the historic centre's lot generator.
  let seed = 831
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let x = -4950; x < 5900; x += 63)
    for (let z = -2300; z < 5250; z += 59) {
      if (
        (x > -95 && x < 2080 && z < 2075) ||
        z < -1850 ||
        (z < 1150 && x > 0) ||
        (x < -3000 && z < -1500) ||
        (z < 770 && x > 1.02 * z - 600)
      )
        continue
      if (rand() < 0.37) continue
      const X = x + rand() * 21,
        Z = z + rand() * 16
      if (Z < bank(X) + 58) continue
      if (
        (roads.probe(X, Z)?.gap ?? 100) < 39 ||
        (X > -3800 && X < -1860 && Z > 2600 && Z < 3720) ||
        (X > -100 && X < 565 && Z > 2550 && Z < 2860) ||
        (X > 3700 && Z > 4550)
      )
        continue
      const h = 9 + Math.floor(rand() ** 2 * 11) * 3
      const w = 14 + rand() * 13,
        d = 15 + rand() * 13
      box(
        [0xb77650, 0xbcb8a3, 0xddbb92, 0xcc987b][Math.floor(rand() * 4)],
        X,
        h / 2,
        Z,
        w,
        h,
        d,
        0,
        env.plaster,
      )
      solids.box(X, Z, w, d)
      for (let k = 2; k < h; k += 3)
        box(0x465257, X, k, Z, w + 0.18, 1.41, d + 0.18)
      for (let k = -2; k <= 2; k++)
        box(
          0xe3caba,
          X + (k * (w - 0.8)) / 4,
          h / 2,
          Z,
          0.93,
          h + 0.3,
          d + 0.38,
        )
      box(0xbba998, X, h + 0.2, Z, w + 0.66, 0.42, d + 0.66)
      box(0x776e61, X, h + 1.4, Z, 4.3, 2.8, 4.3)
    }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = 260 + k * (12 + i * 10)
      box(0xc0a08b, x, 0.24, 2611, 4, 0.5, 3.6, 0, env.stone)
      plant(x, 2611, 0.72)
      solids.box(x, 2611, 4, 3.6)
      for (let j = 0; j < 3; j++)
        box(0x424c51, x + j - 1, 0.49, 2613, 0.16, 0.97, 0.16)
    }
    for (let i = 0; i < 4; i++) {
      const x = 3738 + k * (18 + i * 9)
      box(0xb68252, x, 0.25, 714, 3, 0.5, 2, 0, env.stone)
      plant(x, 714, 0.8)
    }
  }
  for (const [x, z] of [
    [3875, 4642],
    [5198, 4624],
    [5500, 5825],
  ]) {
    for (let i = -4; i < 5; i++) {
      box(0xb48469, x + i * 23, 9, z, 20, 18, 17, 0, env.brick)
      for (let j = 1; j < 6; j++)
        box(0x394c51, x + i * 23, j * 3, z, 20.3, 1.43, 17.3)
      solids.box(x + i * 23, z, 20, 17)
    }
  }
  return (t, x, z) => {
    const signal = t % 30
    for (const { bulb, i, k } of poles) {
      const phase = k > 0 ? signal : (signal + 15) % 30
      bulb.material.color.setHex(
        i === (phase < 12 ? 2 : phase < 15 ? 1 : 0)
          ? [0xff2312, 0xffc12f, 0x10fc78][i]
          : 0x171715,
      )
    }
    let count = 0
    for (const p of people) {
      if (hypot(p.x - x, p.z - z) > 210) continue
      const u = (t * p.speed + p.offset) % (4 * p.w)
      const X = p.x + Math.abs(u - 2 * p.w) - p.w,
        dir = u > 2 * p.w ? 1 : -1
      function part(c, dx, y, dz, w, h, d, a = 0) {
        obj.position.set(X + dx * dir, y, p.z + dz)
        obj.scale.set(w, h / 2, d)
        obj.rotation.z = a * dir
        obj.updateMatrix()
        mesh.setColorAt(count, new T.Color(c))
        mesh.setMatrixAt(count++, obj.matrix)
      }
      const skin = 0x985e3d
      part(p.shirt, 0, 1.09, 0, 0.32, 0.73, 0.43)
      part(skin, 0.025, 1.57, 0, 0.24, 0.32, 0.23)
      part(0x211915, -0.018, 1.67, 0, 0.24, 0.19, 0.24)
      for (const k of [-1, 1]) {
        const f = sin(t * 6.65 * p.speed + p.offset) * k
        part(0x25313d, 0.13 * f, 0.46, k * 0.098, 0.145, 0.86, 0.165, f * 0.35)
        part(0x252222, 0.28 * f + 0.06, 0.081, k * 0.098, 0.26, 0.15, 0.16)
        part(
          p.shirt,
          -0.051 * f,
          1.17,
          k * 0.216,
          0.103,
          0.36,
          0.123,
          -f * 0.41,
        )
        part(
          skin,
          -0.14 * f + 0.038,
          0.92,
          k * 0.221,
          0.083,
          0.31,
          0.091,
          0.23 - f * 0.41,
        )
      }
    }
    mesh.count = count
    if (count) {
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
    }
  }
}
