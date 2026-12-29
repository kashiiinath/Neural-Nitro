import * as T from 'three'

// Vignettes are on the footway and use the district's existing metre grid.
export function furnish({
  add,
  env,
  cube,
  orb,
  round,
  metal,
  line,
  clearance,
  field,
}) {
  const pi = Math.PI
  const pole = 0x47534a,
    tyre = 0x282726
  const halo = new T.PlaneGeometry().rotateX(-pi / 2)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d'),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(30,18,14,.62)')
  g.addColorStop(0.36, 'rgba(30,18,14,.44)')
  g.addColorStop(1, 'rgba(30,18,14,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
  const dark = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  })
  const shade = (x, y, z, w, d) =>
    add(0xffffff, x, y, z, w, 1, d, -0.16, halo, dark)
  const axis = new T.Vector3(0, 1, 0)
  function bar(from, to, diameter, color = pole) {
    const A = new T.Vector3(...from),
      B = new T.Vector3(...to),
      mid = A.clone().lerp(B, 0.5),
      dir = B.sub(A)
    add(
      color,
      mid.x,
      mid.y,
      mid.z,
      diameter,
      dir.length(),
      diameter,
      0,
      round,
      metal,
      new T.Quaternion().setFromUnitVectors(axis, dir.normalize()),
    )
  }
  const tread = new T.TorusGeometry(0.33, 0.028, 6, 30),
    rim = new T.TorusGeometry(0.307, 0.009, 5, 28)
  function cycle(x, z, a, color) {
    const p = (u, h, v = 0) => [
      x + Math.cos(a) * u + Math.sin(a) * v,
      h + 0.155,
      z - Math.sin(a) * u + Math.cos(a) * v,
    ]
    shade(x, 0.15, z, 2.1, 0.77)
    for (let k of [-0.56, 0.56]) {
      add(tyre, ...p(k, 0.35), 1, 1, 1, a, tread, metal)
      add(0xc5bebb, ...p(k, 0.35), 1, 1, 1, a, rim, metal)
      for (let i = 0; i < 12; i++)
        bar(
          p(k, 0.35),
          p(
            k + 0.31 * Math.sin((i * pi) / 6),
            0.35 + 0.31 * Math.cos((i * pi) / 6),
          ),
          0.005,
          0xb6bbb3,
        )
    }
    for (let [u, y, v, h] of [
      [-0.56, 0.35, -0.12, 0.35],
      [-0.56, 0.35, -0.22, 0.82],
      [-0.12, 0.35, -0.22, 0.82],
      [-0.12, 0.35, 0.36, 0.76],
      [-0.22, 0.82, 0.36, 0.78],
      [0.56, 0.35, 0.32, 0.94],
    ])
      bar(p(u, y), p(v, h), 0.034, color)
    bar(p(0.32, 0.94, -0.24), p(0.32, 0.94, 0.24), 0.036)
    add(tyre, ...p(-0.24, 0.88), 0.26, 0.07, 0.17, a, orb)
    bar(p(-0.06, 0.35), p(-0.14, 0, 0.24), 0.024)
  }
  const canopy = new T.ConeGeometry(1.34, 0.45, 12, 1, true, 0, pi / 6)
  const warm = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    roughness: 0.89,
  })
  function parasol(x, y, z, col) {
    bar([x, y, z], [x, y + 2.94, z], 0.055)
    for (let j = 0; j < 12; j++)
      add(
        j % 2 ? 0xeeddb5 : col,
        x,
        y + 2.61,
        z,
        1,
        1,
        1,
        (j * pi) / 6,
        canopy,
        warm,
      )
    for (let i = 0; i < 12; i++) {
      let t = (i * pi) / 6
      bar(
        [x, y + 2.76, z],
        [x + Math.sin(t) * 1.31, y + 2.39, z + Math.cos(t) * 1.31],
        0.017,
      )
    }
  }
  for (let [x, z, a, col] of [
    [430, 796.25, -0.21, 0x802d24],
    [447, 799.2, -0.28, 0x243736],
    [475, 803.69, -0.48, 0x21495d],
    [986, 958, -0.25, 0x39382e],
    [988, 958.55, -0.18, 0xa44121],
  ])
    cycle(x, x < 600 ? z - 1.63 : z, a, col)
  // Narrow tea counter and enamel tumbler stand under a canvas umbrella.
  for (let [x, z, col] of [
    [418, 793.2, 0x92322c],
    [464, 800.6, 0x315b46],
    [510, 807.9, 0xb77922],
    [1034, 970.6, 0x96342a],
  ]) {
    if (clearance(x, z) < 1.7) continue
    shade(x, 0.153, z, 3.3, 1.93)
    parasol(x, 0.13, z, col)
    add(col, x, 0.63, z, 1.75, 0.99, 0.86, -0.16, cube, env.plaster)
    add(0xb4ada2, x, 1.17, z, 2, 0.08, 1, -0.16, cube, metal)
    for (let j = 0; j < 4; j++) {
      add(
        0xbfc2b7,
        x - 0.69 + 0.17 * j,
        1.34,
        z + 0.04,
        0.134,
        0.25,
        0.134,
        0,
        round,
        metal,
      )
      add(
        0x77422a,
        x - 0.69 + 0.17 * j,
        1.469,
        z + 0.04,
        0.105,
        0.011,
        0.105,
        0,
        round,
      )
    }
    add(0xc2bfb1, x + 0.46, 1.43, z, 0.53, 0.56, 0.49, 0, orb, metal)
    add(0x423627, x + 0.46, 1.71, z, 0.24, 0.08, 0.24, 0, round)
    bar([x + 0.57, 1.39, z], [x + 0.83, 1.62, z], 0.082, 0x99958b)
  }
  for (const [x, z] of [
    [436, 817.5],
    [454, 821.2],
    [997, 960],
    [1030, 969],
  ]) {
    add(0x426450, x, 0.52, z, 0.62, 1, 0.62, 0, round, metal)
    add(0xb2af92, x, 1, z, 0.66, 0.085, 0.66, 0, round, metal)
    add(0x181c1a, x, 1.05, z, 0.53, 0.037, 0.53, 0, round)
  }
  // Canopy of lamps and smaller field-side paths continue beyond the gate.
  for (let i = 0; i < field.length - 1; i++) {
    let [a, b] = field[i],
      [x, z] = field[i + 1]
    line(
      0xb49c7e,
      a * 0.948 + 53,
      b * 0.948 + 61,
      x * 0.948 + 53,
      z * 0.948 + 61,
      0.029,
      0.028,
      2.6,
      env.walk,
    )
  }
}
