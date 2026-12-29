import { furnish } from './furniture'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { trees } from './trees'

export function loadHero(q, add) {
  const loader = new GLTFLoader()
  return Promise.all(
    ['golghar', 'gateway', 'memorial']
      .map((name) =>
        loader.loadAsync(new URL(`./${name}.glb`, import.meta.url).href),
      )
      .concat([trees(q, add)]),
  )
}
export async function buildHero(ctx) {
  const {
    q,
    scene,
    add,
    line,
    env,
    cube,
    round,
    orb,
    metal,
    glass,
    clearance,
    moduleAt,
    seg,
  } = ctx
  furnish(ctx)
  const [granary, gate, statue, plant] = await ctx.assets
  const { sin, cos, PI } = Math
  let seed = 9928
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function mount(asset, x, z, a = 0) {
    const group = asset.scene
    group.position.set(x, 0, z)
    group.rotation.y = a
    group.traverse((o) => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = true
      const m = o.material
      m.side = T.DoubleSide
      if (m.metalness > 0.25 || m.name === 'Deep reveals') return
      const t = env.stone
      Object.assign(m, {
        map: t.map,
        normalMap: t.normalMap,
        roughnessMap: t.roughnessMap,
        aoMap: t.aoMap,
      })
      m.normalScale.set(0.39, 0.39)
      m.color.multiplyScalar(asset === granary ? 1.12 : 1.65)
      // Radial Blender UVs follow the circumference. Vertical mineral streaks
      // and ground moisture are attenuated above the plinth.
      if (asset === granary) {
        m.onBeforeCompile = (shader) => {
          shader.vertexShader =
            'varying vec3 surfacePoint;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nsurfacePoint=position;',
            )
          shader.fragmentShader =
            'varying vec3 surfacePoint;\n' +
            shader.fragmentShader.replace(
              '#include <map_fragment>',
              `
           #include <map_fragment>
           vec2 shift=texture2D(map,vMapUv*.44).rg;
           float streak = texture2D(map, vMapUv*vec2(3.4,.17)+shift*.108).r;
           diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*vec3(.62,.61,.58),.56);
           diffuseColor.rgb*=.78+shift.x*.67;
           float damp=1.-smoothstep(.18,1.6+streak*2.25,surfacePoint.y);
           diffuseColor.rgb*=clamp(.76+streak*.76,.58,1.21)*(1.-.5*damp);
         `,
            )
        }
      }
    })
    scene.add(group)
  }
  mount(granary, 449, 854)
  mount(gate, 1013, 964, -0.303)
  mount(statue, 1020, 1185)
  function blade(c, x, y, z, w, h, d, a = 0, m = metal) {
    add(c, x, y, z, w, h, d, a, cube, m)
  }
  const shrub = new T.DodecahedronGeometry(0.5, 1),
    hedge = new T.MeshStandardMaterial({
      map: env.grass.map,
      roughness: 0.9,
      color: new T.Color(3.2, 4, 2.7),
    })
  const cone = new T.ConeGeometry(0.34, 0.25, 6)
  const iron = 0x2a3531
  function lamp(x, z) {
    add(iron, x, 1.91, z, 0.087, 3.82, 0.087, 0, round, metal)
    for (const [y, d, h] of [
      [0.35, 0.24, 0.7],
      [0.75, 0.17, 0.19],
      [3.5, 0.21, 0.1],
      [3.65, 0.4, 0.08],
      [4.24, 0.58, 0.074],
      [4.49, 0.105, 0.24],
    ])
      add(iron, x, y, z, d, h, d, 0, round, metal)
    add(iron, x, 4.35, z, 1, 1, 1, 0, cone, metal)
    add(0xf3e2ad, x, 3.95, z, 0.38, 0.55, 0.38, 0, round)
    for (let d of [-1, 1])
      for (let f of [-1, 1])
        blade(iron, x + d * 0.15, 3.95, z + f * 0.15, 0.031, 0.6, 0.031)
  }
  function bench(x, z, a) {
    const point = (d, v) => [
      x + cos(a) * d + sin(a) * v,
      z - sin(a) * d + cos(a) * v,
    ]
    for (let i = 0; i < 6; i++) {
      const [u, v] = point(0, i < 3 ? i * 0.18 - 0.18 : 0.26)
      blade(
        0x885437,
        u,
        i < 3 ? 0.49 : 0.22 + i * 0.14,
        v,
        1.96,
        0.092,
        i < 3 ? 0.155 : 0.09,
        a,
        env.stone,
      )
    }
    for (let d of [-0.76, 0.76]) {
      const [u, v] = point(d, 0)
      blade(iron, u, 0.24, v, 0.094, 0.52, 0.47, a)
      const [A, B] = point(d, 0.26)
      blade(iron, A, 0.66, B, 0.07, 0.71, 0.07, a)
    }
  }
  // Golghar's walled gardens sit behind Ashok Rajpath.
  const pathAngle = -0.16
  add(0xf6f2e6, 444, -0.08, 864, 153, 0.2, 91, -0.16, cube, env.grass)
  for (let j = 0; j < 78; j++) {
    const t = (j * PI * 2) / 78,
      px = 442 + sin(t) * (74 + 3 * sin(t * 7)),
      pz = 858 + cos(t) * (43 + 6 * sin(t * 4))
    if (pz > 835 && clearance(px, pz) > 8)
      add(0xc7cb8e, px, -0.24, pz, 24, 0.54, 17, t, shrub, env.grass)
  }
  line(0xf5d3b6, 445, 819, 446, 838, 0.04, 0.05, 6.6, env.walk)
  const ring = new T.RingGeometry(20.3, 23.7, 104)
  ring.rotateX(-PI / 2)
  add(0xe4c09e, 449, 0.065, 854, 1, 1, 1, 0, ring, env.walk)
  for (let i = 0; i < 98; i++) {
    let a = (i * 2 * PI) / 98
    let u = 449 + 24.2 * sin(a),
      v = 854 + 24.2 * cos(a)
    if (Math.abs(u - 445) < 4 && v < 854) continue
    blade(0x9b503b, u, 0.25, v, 1.61, 0.53, 0.45, a, env.plaster)
    for (let k = 0; k < 3; k++)
      add(
        k % 2 ? 0x718231 : 0x566524,
        u + cos(a) * (k - 1) * 0.52,
        0.51,
        v - sin(a) * (k - 1) * 0.52,
        0.93,
        0.72 + rand() * 0.27,
        1,
        a,
        shrub,
        hedge,
      )
    if (i % 10 === 0) lamp(449 + 25.5 * sin(a), 854 + 25.5 * cos(a))
  }
  for (let x = 367; x < 518; x += 3) {
    const z = 815.8 + (x - 416) * 0.158
    if (Math.abs(x - 445) < 6) continue
    blade(0xac5a41, x, 0.32, z, 3.09, 0.64, 0.42, pathAngle, env.plaster)
    blade(0xf0e4d3, x, 0.67, z, 3.09, 0.11, 0.51, pathAngle, env.stone)
    blade(
      0xc9845d,
      x - 1.5,
      1.02,
      z - 0.24,
      0.45,
      2,
      0.45,
      pathAngle,
      env.plaster,
    )
    blade(
      0xf0ddc3,
      x - 1.5,
      2.05,
      z - 0.24,
      0.54,
      0.16,
      0.54,
      pathAngle,
      env.stone,
    )
    for (let i = -5; i <= 5; i++)
      blade(
        iron,
        x + i * 0.24,
        1.24,
        z + i * 0.038,
        0.028,
        1.09,
        0.03,
        pathAngle,
      )
    blade(iron, x, 1.68, z, 3.1, 0.048, 0.055, pathAngle)
    if (x % 12 === 7 && x < 427) bench(x, z - 1, pathAngle)
  }
  for (let x of [439, 451]) {
    const z = 815.8 + (x - 416) * 0.158
    blade(0xb8724d, x, 1.42, z, 0.92, 2.92, 0.92, pathAngle, env.plaster)
    blade(0xeed7ac, x, 2.9, z, 1.18, 0.21, 1.19, pathAngle, env.stone)
    add(0xfde6c2, x, 3.32, z, 0.58, 0.58, 0.58, 0, orb)
  }
  for (let x of [375, 387, 397, 460, 472, 488, 502, 518]) {
    const z = 823 + (x - 416) * 0.158
    plant(x, z, 0.85 + rand() * 0.42)
  }
  for (let i = 0; i < 57; i++) {
    const a = i * 2.4,
      u = 449 + (43 + rand() * 21) * sin(a),
      v = 859 + (36 + rand() * 21) * cos(a)
    if (v > 842 && clearance(u, v) > 6) plant(u, v, 0.8 + rand() * 0.7)
  }
  // Maidan paths and iron enclosure. Avoid closing the gate or projecting onto roads.
  const path = (x, z, X, Z, w) =>
    line(0xe6c192, x, z, X, Z, 0.028, 0.023, w, env.walk)
  path(705, 1127, 1312, 1290, 4.3)
  path(1013, 965, 1020, 1180, 6.1)
  path(1020, 1190, 966, 1361, 5.1)
  path(919, 958, 853, 1320, 3.8)
  path(777, 1251, 1231, 1049, 1.24)
  path(718, 1161, 1165, 1378, 0.9)
  for (let i = 1; i < ctx.field.length; i++) {
    const [x, z] = ctx.field[i - 1],
      [X, Z] = ctx.field[i],
      l = Math.hypot(X - x, Z - z)
    if (l < 0.1) continue
    for (let k = 0; k < l; k += 2.6) {
      const u = x + ((X - x) * k) / l,
        v = z + ((Z - z) * k) / l
      if ((u > 994 && u < 1033 && v < 1030) || clearance(u, v) < 0.6) continue
      const a = Math.atan2(z - Z, X - x),
        len = Math.min(2.6, l - k)
      for (let h of [0.91, 1.99])
        blade(
          iron,
          u + (len * cos(a)) / 2,
          h,
          v - (len * sin(a)) / 2,
          len,
          0.062,
          0.08,
          a,
        )
      for (let d = 0; d < len; d += 0.23)
        blade(iron, u + d * cos(a), 1.46, v - d * sin(a), 0.035, 1.32, 0.04, a)
    }
  }
  for (let i = 0; i < 60; i++) {
    const u = 779 + i * 8,
      v = 924 + (u - 800) * 0.235 + rand() * 17
    if (Math.abs(u - 1013) > 29 && ctx.inside(u, v))
      plant(u, v, 0.8 + rand() * 0.83)
  }
  for (let d of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const u = 1013 + d * 4.5 + i * 0.54,
        z = 975 + i * 21
      lamp(u, z)
      if (i % 2 === 0) bench(u + d * 1.6, z + 4, (d * PI) / 2)
    }
    for (let i = 0; i < 6; i++)
      plant(1013 + d * (19 + 6 * i), 984 + d * i * 1.5, 0.85 + rand() * 0.48)
  }
  // Individually fitted frontages on the north side of Ashok Rajpath.
  const frontage = [
    [365, 13, 3, 'मगध पुस्तक भंडार', 'MAGADH BOOKS', 0x743f2d, 0xc19878],
    [380, 15, 4, 'बिहार खादी', 'HANDLOOMS', 0x745124, 0xd2bb94],
    [394, 11, 2, 'शिव चाय घर', 'TEA  •  SNACKS', 0x306251, 0xcad1b3],
    [408, 16, 4, 'राजधानी मेडिकल', 'MEDICAL STORES', 0x245052, 0xe7dace],
    [426, 16, 3, 'गंगा मिष्ठान', 'SWEETS  &  NAMKEEN', 0x902e25, 0xe1b995],
    [442, 12, 2, 'बाँकीपुर प्रेस', 'PRINT  •  COPY', 0x374c69, 0xb9c0ae],
    [
      460,
      17,
      5,
      'पाटलिपुत्र वस्त्र',
      'PATLIPUTRA TEXTILES',
      0x942f22,
      0xd3a785,
    ],
    [476, 13, 3, 'पटना बेकरी', 'PATNA BAKERY', 0x275149, 0xd9b286],
    [491, 15, 4, 'संगम ऑप्टिकल्स', 'SANGAM OPTICALS', 0x193e62, 0xd6d1bf],
    [506, 13, 2, 'नालंदा स्टेशनरी', 'NALANDA STATIONERY', 0x9d4a2a, 0xb5bda7],
    [519, 11, 4, 'फूल बाजार', 'FLOWER MARKET', 0x704059, 0xe2c5b4],
  ]
  const fanGeo = new T.BoxGeometry(1.1, 0.07, 0.041),
    fans = []
  for (const [
    id,
    [x, w, floors, name, eng, brand, hue],
  ] of frontage.entries()) {
    const z = 793.6 + (x - 384.7) * 0.16 - 10.1 - rand() * 0.85,
      a = pathAngle,
      h = 4.12 + floors * 3.06
    const point = (u, v) => [
      x + u * cos(a) + v * sin(a),
      z - u * sin(a) + v * cos(a),
    ]
    function part(c, u, y, v, W, H, D, m = env.plaster) {
      const [px, pz] = point(u, v)
      blade(c, px, y, pz, W, H, D, a, m)
    }
    function kit(n, u, y, v, s = 1) {
      const [px, pz] = point(u, v)
      moduleAt(n, px, y, pz, s, 1, 1, a)
    }
    // Continuous paving and open shop bays, with shelves behind the reveal
    part(0xc4ada1, 0, 0.025, -2, w + 0.9, 0.24, 17, env.walk)
    part(hue, 0, h / 2, -7.45, w, h, 10)
    part(
      hue,
      0,
      (h + 4) / 2,
      -1.12,
      w,
      h - 4,
      2.68,
      id % 3 === 1 ? env.brick : env.plaster,
    )
    part(0x39312a, 0, 1.72, -2.35, w, 3.3, 0.16, metal)
    for (let s of [-1, 1]) {
      part(hue, s * (w / 2 - 0.28), 1.9, -0.81, 0.55, 3.8, 3.5)
      part(0xc2b6a1, s * (w / 2 - 0.61), h * 0.51, 0.48, 0.095, h, 0.11, metal)
      part(hue, s * w * 0.48, h + 0.41, -6, 0.25, 0.91, 12.5)
      for (let j = 0; j < 4; j++) {
        part(
          0x574537,
          s * w * 0.24,
          0.58 + j * 0.45,
          -1.9,
          w * 0.46,
          0.067,
          0.64,
          metal,
        )
        for (let k = 0; k < 13; k++)
          part(
            [0xac803f, 0x6b554a, 0x58746d, 0x854039, 0xb1ada1][
              Math.floor(rand() * 5)
            ],
            s * w * 0.24 + (k - 6) * w * 0.032,
            0.79 + j * 0.45,
            -1.7,
            w * 0.029,
            0.17 + rand() * 0.19,
            0.29,
            metal,
          )
      }
    }
    for (let j = -2; j <= 2; j++)
      part(0x69615a, j * w * 0.192, 1.42, 0.21, 0.11, 2.74, 0.15, metal)
    const shutter = id % 2 === 1 ? 1 : -1
    for (let j = 0; j < 29; j++)
      part(
        j % 2 ? 0x726a60 : 0x807b70,
        shutter * w * 0.348,
        0.22 + j * 0.09,
        0.12,
        w * 0.215,
        0.087,
        0.17,
        metal,
      )
    part(brand, 0, 0.57, -0.31, w * 0.42, 0.93, 0.72)
    part(0xd0b281, 0, 1.08, -0.31, w * 0.43, 0.08, 0.84)
    const bladeFan = new T.Mesh(fanGeo, metal)
    const [fx, fz] = point(-w * 0.17, -0.74)
    bladeFan.position.set(fx, 2.28, fz)
    scene.add(bladeFan)
    fans.push(bladeFan)
    const sign = document.createElement('canvas')
    sign.width = 1024
    sign.height = 160
    const c = sign.getContext('2d')
    c.fillStyle = '#' + brand.toString(16).padStart(6, '0')
    c.fillRect(0, 0, 1024, 160)
    c.lineWidth = 3
    c.strokeStyle = '#dbbf87'
    c.strokeRect(9, 8, 1006, 144)
    c.fillStyle = '#fff1d4'
    c.font = 'bold 79px Nirmala UI, sans-serif'
    c.fillText(name, 32, 98, 715)
    c.font = 'bold 26px Arial'
    c.fillText(eng, 37, 136, 620)
    c.textAlign = 'right'
    c.font = 'bold 24px Nirmala UI'
    c.fillText('अशोक राजपथ', 984, 68)
    c.fillText('PATNA   •   0' + (id + 1), 984, 112)
    const tex = new T.CanvasTexture(sign)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    part(
      0xffffff,
      0,
      3.43,
      0.54,
      w - 0.26,
      1.37,
      0.24,
      new T.MeshStandardMaterial({ map: tex }),
    )
    for (let k = 0; k < 24; k++) {
      const c = id % 3 === 1 && k % 2 ? 0xe1c69f : brand,
        u = ((k + 0.5) / 24 - 0.5) * (w - 0.4)
      part(c, u, 2.68, 1.1, (w - 0.4) / 24, 0.08, 1.74, metal)
      part(c, u, 2.53, 1.93, (w - 0.4) / 24, 0.27, 0.064, metal)
    }
    for (let k = 0; k < floors; k++) {
      const y = 5.52 + k * 3.06
      kit('veranda' + ((id + (id % 3 === 0 ? k : 0)) % 4), 0, y, 0.16, w / 12)
      for (let j = -1; j < 2; j++) {
        part(0x293c42, j * w * 0.31, y, 0.21, w * 0.22, 1.76, 0.11, glass)
        if ((id + j + k) % 3 === 0)
          part(
            0xbda47a,
            j * w * 0.31,
            y + 0.18,
            0.3,
            w * 0.2,
            1.05,
            0.02,
            metal,
          )
      }
      if (k % 2 === 0 || id % 4 === 1)
        kit('ac', (id % 2 ? -1 : 1) * w * 0.15, y - 0.21, 0.57)
      if (id % 3 === 2)
        for (let d = 0; d < 9; d++)
          part(hue, w * 0.362 + d * 0.17, y, 0.73, 0.083, 3, 1.2)
      if (id % 3 === 0) part(hue, 0, y + 1.11, 0.81, w, 0.17, 1.47)
    }
    part(0xaba092, 0, h, -5.6, w + 0.5, 0.33, 13.4, env.stone)
    part(hue, 0, h + 0.55, 0.38, w, 0.89, 0.28)
    part(0x827568, 0, h + 1, 0.38, w, 0.09, 0.41)
    part(hue, w * 0.24, h + 1.48, -3, 3.4, 2.94, 4, env.stone)
    kit('tank', -w * 0.23, h + 0.19, -0.86)
    if (id % 2 === 0) kit('tank', -w * 0.23 + 1.84, h + 0.19, -0.98)
    if (id % 3 === 1) kit('cart', -2, 0.12, 3.2)
    if (id % 3 === 0) kit('power', w * 0.4, 0.12, 1.58)
    if (id % 2 === 1) {
      const [u, v] = point(w * 0.34, 3.75)
      plant(u, v, 0.61 + rand() * 0.28)
    }
    if (id % 2 === 0)
      for (let n of [-1, 1]) {
        const [u, v] = point(n * w * 0.365, 2.69)
        add(0x9c5034, u, 0.48, v, 0.62, 0.7, 0.62, 0, round, env.stone)
        add(0x728345, u, 1, v, 0.97, 1, 0.99, 0, shrub, hedge)
      }
  }
  // Small plots and deeper skyline behind the park.
  for (let i = 0; i < 34; i++) {
    const x = 339 + (i % 12) * 15.65 + rand() * 4,
      z = 915 + Math.floor(i / 12) * 21 + rand() * 4
    if (clearance(x, z) < 13) continue
    const h = 8 + Math.floor(rand() * 6) * 3
    blade(
      0xc9b9a0,
      x,
      h / 2,
      z,
      13,
      h,
      15,
      -0.09,
      i % 6 === 0 ? env.brick : env.plaster,
    )
    for (let y = 3; y < h; y += 3) {
      blade(0x435254, x, y, z, 13.16, 1.19, 15.17, -0.09, glass)
      blade(0xbdaf9d, x, y + 1, z, 13.5, 0.15, 15.7, -0.09, env.stone)
    }
    add(0x484644, x + 3, h + 1, z, 2.1, 2, 2.1, 0, round)
  }
  // Roofline behind the immediate block. Use setbacks and alternate exposed brick.
  for (let i = 0; i < 12; i++) {
    let x = 353 + i * 14.5,
      z = 716 + rand() * 27,
      h = 13 + rand() * 19
    if (clearance(x, z) < 12) continue
    blade(
      0xb1a89a,
      x,
      h / 2,
      z,
      14,
      h,
      18,
      -0.16,
      i % 2 ? env.plaster : env.brick,
    )
    for (let k = 3; k < h; k += 3.1)
      blade(0x4a5252, x, k, z, 14.14, 1.21, 18.13, -0.16, glass)
    add(0x3a3837, x + 2, h + 1.33, z, 2.12, 2.66, 2.12, 0, round)
  }

  // Worn wheel paths and branching repairs projected onto the existing lane mesh.
  const surface = document.createElement('canvas')
  surface.width = 2048
  surface.height = 512
  const ink = surface.getContext('2d')
  for (let i = 0; i < 4900; i++) {
    const px = rand() * 2048,
      py = rand() * 512
    ink.fillStyle =
      rand() > 0.28 ? 'rgba(43,34,27,.27)' : 'rgba(249,232,203,.25)'
    ink.fillRect(px, py, 1 + rand() * 2.6, 0.9 + rand() * 2.1)
  }
  for (let y of [6, 505, 73, 189, 317, 442]) {
    for (let j = 0; j < 90; j++) {
      ink.fillStyle = 'rgba(34,26,21,.018)'
      ink.fillRect(
        rand() * 2048,
        y - 16 + rand() * 30,
        rand() * 500,
        rand() * 14,
      )
    }
  }
  function fissure(x, y, a, n) {
    ink.beginPath()
    ink.moveTo(x, y)
    for (let i = 0; i < n; i++) {
      a += (rand() - 0.5) * 0.85
      x += cos(a) * 8
      y += sin(a) * 8
      ink.lineTo(x, y)
    }
    ink.strokeStyle = 'rgba(41,33,31,.37)'
    ink.lineWidth = 1.1 + rand() * 2.1
    ink.stroke()
    if (n > 9) {
      fissure(x, y, a + 0.8, Math.floor(n / 2))
      fissure(x, y, a - 0.45, Math.floor(n * 0.72))
    }
  }
  for (let i = 0; i < 9; i++)
    fissure(rand() * 2048, rand() * 512, rand() * 6, 18)
  const tex = new T.CanvasTexture(surface)
  tex.anisotropy = 8
  tex.colorSpace = T.SRGBColorSpace
  const wear = new T.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  })
  const plane = new T.PlaneGeometry().rotateX(-PI / 2)
  for (let s of seg) {
    if (
      ![998710412, 998710414, 121064563, 28737151].includes(s.id) ||
      s.x > 1130 ||
      s.len < 8
    )
      continue
    const a = Math.atan2(-s.v, s.u)
    const count = Math.ceil(s.len / 42)
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) * s.len) / count
      add(
        0xffffff,
        s.x + t * s.u,
        0.081,
        s.z + t * s.v,
        s.len / count,
        1,
        s.w,
        a + (i % 2) * PI,
        plane,
        wear,
      )
    }
  }
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 15; j++) {
      const x = (k ? 731 : 399) + j * 0.079,
        z = (k ? 881 : 801) + j * 1.05
      if (clearance(x, z) < -2.1)
        blade(0xb3a994, x, 0.094, z, 3.1, 0.012, 0.51, -0.158, env.stone)
    }
  // Timber benches and a small group of animated pigeons, local to the Maidan lawn.
  const wings = new T.BufferGeometry()
  wings.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, -0.14, 0.39, 0.04, 0.14, 0, 0, 0.12, 0, 0, -0.14, -0.39, 0.04,
        0.14, 0, 0, 0.12,
      ],
      3,
    ),
  )
  const flock = new T.InstancedMesh(
    wings,
    new T.MeshBasicMaterial({ color: 0x49483f, side: T.DoubleSide }),
    18,
  )
  flock.frustumCulled = false
  scene.add(flock)
  const bird = new T.Object3D()
  return (time, x, z) => {
    for (const fan of fans) {
      fan.visible =
        Math.abs(fan.position.x - x) < 80 && Math.abs(fan.position.z - z) < 60
      fan.rotation.y = time * 3
    }
    flock.visible = x > 785 && x < 1220 && z > 795 && z < 1320
    if (!flock.visible) return
    for (let i = 0; i < 18; i++) {
      let a = time * 0.27 + i * 0.16
      bird.position.set(
        1018 + 34 * sin(a) + sin(10 * i) * 3,
        7 + i * 0.27 + sin(i + time),
        1022 + 25 * cos(a) + cos(14 * i) * 5,
      )
      bird.rotation.y = a
      bird.rotation.z = 0.31 * sin(time * 7 + i)
      bird.updateMatrix()
      flock.setMatrixAt(i, bird.matrix)
    }
  }
}
