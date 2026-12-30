import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { bank, opposite } from './banks'

export async function neighbourhoods(
  scene,
  kit,
  roads,
  env,
  solids,
  lamps,
  plant,
  clearance,
) {
  const lib = (
    await new GLTFLoader().loadAsync(
      new URL('./districts.glb', import.meta.url).href,
    )
  ).scene
  const { box } = kit
  const { cos, sin, PI, hypot } = Math
  let seed = 633
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  lib.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'Masonry') return
    const t = env.stone
    Object.assign(o.material, {
      map: t.map,
      normalMap: t.normalMap,
      roughnessMap: t.roughnessMap,
      aoMap: t.aoMap,
    })
    o.material.normalScale.set(0.3, 0.3)
    o.material.color.setScalar(2.2)
  })
  function asset(name, x, z, a = 0, w = 0, d = 0, scale = 1) {
    kit.model(name, lib, x, 0, z, a, false, scale)
    if (w) solids.box(x, z, w * scale, d * scale, a)
  }
  function sign(text, x, y, z, width, height, a = 0, color = '#135747') {
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 128
    const c = canvas.getContext('2d')
    c.fillStyle = color
    c.fillRect(0, 0, 768, 128)
    c.strokeStyle = c.fillStyle = '#fff4db'
    c.lineWidth = 4
    c.strokeRect(6, 6, 756, 116)
    c.font = 'bold 77px Nirmala UI, Arial'
    c.textAlign = 'center'
    c.fillText(text, 384, 90, 706)
    const t = new T.CanvasTexture(canvas)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    const panel = new T.Mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }),
    )
    panel.rotation.y = a
    panel.position.set(x, y, z)
    scene.add(panel)
  }
  // Passenger forecourt and the adjacent cross-platform footbridge.
  asset('Junction', 260, 2656, PI, 95, 24)
  box(0xd3c4af, 260, -0.11, 2624, 162, 0.28, 48, 0, env.walk)
  sign('पटना जंक्शन', 234, 9.9, 2643.5, 24, 2.52, PI, '#923321')
  sign('PATNA JUNCTION', 286, 9.9, 2643.5, 27, 2.52, PI, '#923321')
  for (let i = 0; i < 8; i++) {
    const z = 2705 + i * 13
    box(0xb4ab95, 260, 0.34, z, 408, 0.86, 6, 0, env.walk)
    for (const side of [-1, 1])
      box(0x7e7565, 260, 0.16, z + 6.5 + side * 0.838, 580, 0.28, 0.11)
    for (let j = 0; j < 180; j++)
      box(
        0x665345,
        j * 2.4 + 43,
        0.04,
        z + 6.5,
        0.27,
        0.18,
        3,
        0,
        undefined,
        0,
        true,
      )
    for (let j = 0; j < 10; j++) {
      box(0x4a5151, 152 + j * 23, 3, z, 0.33, 5, 0.33)
      box(i % 2 ? 0x914736 : 0x446976, 152 + j * 23, 5.55, z, 22.9, 0.38, 6.68)
    }
  }
  box(0x6b7474, 310, 7.2, 2750, 5, 0.75, 130)
  for (let j = 0; j < 30; j++)
    box(0x576d75, 310, 8.83, 2690 + j * 4, 0.29, 3.3, 0.34)
  box(0x9fa4a3, 310, 10.6, 2750, 6, 0.3, 130)
  for (const [x, z, heading] of [
    [-9340, 7230, PI],
    [-9460, 7250, PI],
    [-9190, 7310, PI],
    [2460, 813, 0],
    [2540, 745, 0],
    [2670, 812, 0],
  ])
    asset('Ward', x, z, heading, 44, 20)
  asset('Pavilion', 2410, 840, 0, 58, 25)
  sign('पीएमसीएच   •   PMCH', 2410, 11.8, 853.6, 22, 2.65, 0, '#733329')
  sign('AIIMS   •   PATNA', -9340, 7.3, 7219, 20, 2.25, PI, '#1c4562')
  for (let i = 0; i < 4; i++)
    asset('Pavilion', -9410 + i * 87, 7400, PI, 58, 25)
  for (const [x, z, a, name] of [
    [3875, 4714, -PI / 2, 'BHOOTNATH'],
    [5198, 4692, -PI / 2, 'ZERO MILE'],
    [5498, 5725, -0.27, 'PATALIPUTRA BUS TERMINAL'],
  ]) {
    asset('MetroStation', x, z, a)
    for (const k of [-1, 1]) {
      sign(
        name,
        x + k * 8.3 * cos(a),
        12,
        z - k * 8.3 * sin(a),
        18,
        2,
        a + (k * PI) / 2,
        '#154d62',
      )
      for (let j = 0; j < 34; j++)
        box(
          0xaaa798,
          x + cos(a) * k * 10 + sin(a) * j * 0.36,
          4.97 - j * 0.147,
          z - sin(a) * k * 10 + cos(a) * j * 0.36,
          3.3,
          10 - j * 0.294,
          0.38,
          a,
          env.stone,
        )
    }
  }
  for (const [x, z] of [
    [-3530, 2673],
    [169, 2510],
    [2264, 882],
  ]) {
    box(0x8c9291, x, 1, z, 18, 2, 6)
    solids.box(x, z, 18, 6)
    for (let i = 0; i < 6; i++)
      box(0xefae3e, x + i * 3 - 7.5, 1.04, z, 1.46, 2.1, 6.08)
    box(0x758592, x, 4.3, z, 19, 0.32, 6.3)
    for (const s of [-1, 1]) box(0x4a4744, x + s * 8.6, 2, z, 0.21, 4, 0.21)
    sign('METRO  /  WORKS', x, 3.52, z - 3.22, 12, 1.52, PI, '#214461')
  }
  // Shaded ghat plaza, steps, vending court and boardwalk.
  for (let j = 0; j < 12; j++)
    box(
      j % 3 ? 0xdabb94 : 0xae7650,
      3738,
      -2.08 + j * 0.17,
      682 + j * 1.25,
      108,
      0.57,
      1.31,
      0,
      env.stone,
    )
  box(0xdac7a2, 3738, -0.16, 705, 125, 0.36, 19, 0, env.walk)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      asset('Market', 3738 + s * (28 + 7 * i), 709, 0, 4, 2.7)
      asset('Bench', 3738 + s * (7 + 5 * i), 701, 0, 2.3, 0.68)
      box(0x383633, 3738 + s * (9 + 13 * i), 3.1, 697, 0.13, 6.2, 0.13)
      box(
        0xffac51,
        3738 + s * (9 + 13 * i),
        6.34,
        697,
        0.57,
        0.46,
        0.57,
        0,
        lamps,
      )
      for (let j = 0; j < 4; j++)
        box(
          0xff8e23,
          3738 + s * (9 + i * 12 + j * 2),
          0.3,
          695.4,
          0.22,
          0.21,
          0.22,
          0,
          lamps,
        )
    }
    box(0x6e5543, 3738 + s * 31, 0.99, 697, 48, 0.11, 0.12)
    solids.box(3738 + s * 31, 697, 48, 0.2)
    for (let j = 0; j <= 24; j++)
      box(0x6e5543, 3738 + s * (7 + 2 * j), 0.49, 697, 0.095, 1, 0.095)
  }
  sign('गांधी घाट   /   GANDHI GHAT', 3768, 4, 708, 13, 1.9)
  for (const [x, z, name] of [
    [-3467, 2710, 'संजय गांधी जैविक उद्यान'],
    [-2120, 3110, 'राजधानी वाटिका  /  ECO PARK'],
  ]) {
    asset('ParkGate', x, z, PI)
    sign(name, x, 6.5, z - 1.67, 14, 1.86, PI)
    for (let k of [-1, 1]) {
      solids.box(x + 11 * k, z, 10, 4)
      box(0xb09774, x + 63 * k, 1, z, 93, 2, 0.65, 0, env.stone)
      solids.box(x + 63 * k, z, 93, 0.65)
    }
    for (let j = 0; j < 260; j++) {
      const px = x + random() * 330 - 165,
        pz = z + 13 + random() * 300
      if (
        Math.abs(px - x) > 8 &&
        hypot(px - x - 65, pz - z - 153) > 55 &&
        (!roads.probe(px, pz) || roads.probe(px, pz).gap > 4)
      )
        plant(px, pz, 0.84 + random() * 0.86)
    }
    box(0xdec397, x, 0, z + 120, 8, 0.1, 240, 0, env.walk)
    for (let i = 0; i < 14; i++)
      asset('Bench', x + 5.5, z + 15 + i * 14, PI / 2, 2.3, 0.68)
    const pond = new T.Mesh(
      new T.CircleGeometry(1, 64),
      new T.MeshStandardMaterial({
        color: 0x346858,
        roughness: 0.19,
        metalness: 0.12,
      }),
    )
    pond.rotation.x = -PI / 2
    pond.scale.set(43, 60, 1)
    pond.position.set(x + 65, 0.05, z + 153)
    scene.add(pond)
    for (let j = 0; j < 60; j++) {
      const a = (j * PI) / 30,
        px = x + 65 + 43 * cos(a),
        pz = z + 153 + 60 * sin(a)
      box(
        0xb6a88c,
        px,
        0.23,
        pz,
        7,
        0.54,
        1.45,
        Math.atan2(-60 * cos(a), -43 * sin(a)),
        env.stone,
      )
      solids.box(px, pz, 6.5, 6.5, 0, true)
    }
  }
  const avoid = [
    [260, 2660, 150],
    [-3467, 2840, 195],
    [-2120, 3210, 178],
    [3738, 710, 120],
    [2470, 800, 156],
    [-9360, 7310, 227],
    [3875, 4714, 82],
    [5198, 4692, 85],
    [5498, 5725, 80],
  ]
  const lots = new Set()
  for (const { x, z, u, v, a, kind, chain, road } of roads.segments) {
    if (
      kind === 'setu' ||
      kind === 'merge' ||
      kind === 'flyover' ||
      (x > -20 && x < 2030 && z > 0 && z < 2030)
    )
      continue
    for (const side of [-1, 1]) {
      const r =
        road.name === 'JP Ganga Path' ? 54 : kind === 'express' ? 27 : 21
      const px = x + side * r * v,
        pz = z - side * r * u
      if (road.name === 'JP Ganga Path' && side > 0 === u > 0) continue
      if (
        (pz < bank(px) + 20 && pz > opposite(px) - 20) ||
        (Math.abs(px + 4660) < 165 && pz < -2520) ||
        (pz < 750 && px > 2340 && px < 2740)
      )
        continue
      if (avoid.some(([X, Z, R]) => hypot(px - X, pz - Z) < R)) continue
      if (clearance(px, pz) < 13 || roads.probe(px, pz)?.gap < 12) continue
      const key = Math.floor(px / 20) * 10000 + Math.floor(pz / 20)
      if (lots.has(key)) continue
      lots.add(key)
      if (random() < 0.33 || z < -4000 || kind === 'ramp') {
        plant(px, pz, 0.85 + random() * 0.65)
        continue
      }
      const h = 9 + Math.floor(random() * 7) * 3
      if (random() < 0.33)
        asset('Shophouse', px, pz, side > 0 ? a + PI / 2 : a - PI / 2, 14, 15)
      else {
        const tone = [0xd6c6ab, 0xd69372, 0xbabead, 0xe1ac86][
          Math.floor(random() * 4)
        ]
        box(tone, px, h * 0.5, pz, 16, h, 16, a, env.plaster)
        for (let k = 2; k < h; k += 3) {
          box(0x354343, px, k, pz, 16.26, 1.43, 16.26, a)
          box(0xd4c4a6, px, k + 0.86, pz, 16.63, 0.18, 16.63, a)
        }
        for (const k of [-7, -3, 3, 7])
          box(tone, px + k * u, h * 0.5, pz + k * v, 16.56, h, 0.74, a)
        box(0x6a695e, px, h + 1, pz, 2.5, 2.24, 2.5, a)
        solids.box(px, pz, 16, 16, a)
      }
      if (chain % 47 < 25) plant(px - v * side * 10, pz + u * side * 10, 0.95)
    }
  }
  for (let x = -5200; x < 4200; x += 14) {
    if (x > 0 && x < 2008) continue
    const z = bank(x) + 21 + random() * 29
    if (x < 0 && x > -3700 && x % 42 !== 0) continue
    if (
      !avoid.some(([a, b, r]) => hypot(x - a, z - b) < r) &&
      !(Math.abs(x - 2540) < 238 || Math.abs(x + 4660) < 227) &&
      clearance(x, z) > 5 &&
      (roads.probe(x, z)?.gap ?? 50) > 6
    )
      plant(x, z, 1 + random())
    if ((roads.probe(x, opposite(x) - 22)?.gap ?? 50) > 6)
      plant(x, opposite(x) - 22, 1 + random())
  }
  // Institutional setback behind the NIT riverfront and shaded walkway.
  for (const [x, z] of [
    [3625, 809],
    [3550, 808],
    [3860, 858],
    [3960, 864],
    [3540, 955],
    [3610, 954],
  ]) {
    asset('Pavilion', x, z, PI, 58, 25)
    for (const k of [-1, 1]) plant(x + k * 29, z - 22, 1.12)
  }
  for (let x = 3590; x < 3910; x += 9) {
    if (Math.abs(x - 3738) < 28 || roads.probe(x, 762)?.gap < 5) continue
    if (x % 2) plant(x, 762, 0.92)
    box(0xcdbb94, x, 0.59, 757, 9, 1.18, 0.51, 0, env.stone)
    box(0xa75e44, x, 1.07, 757, 0.67, 2.14, 0.71)
    solids.box(x, 757, 9, 0.7)
  }
  // Direction signs are placed over their own carriageway.
  for (const [label, x, y, z, angle] of [
    ['JP SETU   ↑   SONPUR', -3892, 25.6, -2771, -0.626],
    ['GANDHI GHAT   ↗', 3470, 11.9, 618, -1.6],
    ['←  DIGHA    /    JP SETU  ↑', -3700, 11.8, -2480, 0.87],
    ['ATAL PATH', -2650, 12.8, 1046, 0.57],
  ]) {
    sign(label, x, y, z, 10.5, 1.84, angle, '#0b5a44')
    const radius = y > 20 ? 6.9 : 12.1
    box(0x525957, x, y + 1.04, z, 2 * radius, 0.2, 0.2, angle)
    for (const k of [-1, 1])
      box(
        0x535658,
        x + k * radius * cos(angle),
        y - 2.21,
        z - k * radius * sin(angle),
        0.19,
        6.7,
        0.21,
        angle,
      )
  }
}
