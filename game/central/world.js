import { setu } from './patna/routes'
import { activity } from './patna/activity'
import { neighbourhoods } from './patna/districts'
import { districtKit, buildRoads, waterContact } from './patna/streets'
import { railway } from './patna/rail'
import {
  bars,
  section,
  bank,
  breadth,
  opposite as north,
  rows,
  sand,
  shoreHeight,
} from './patna/banks'
import { shipping } from './patna/shipping'
import { grade, obstacles } from './terrain'
import { alluvium } from './hero/background'
import { buildHero, loadHero } from './hero/area'
import * as T from 'three'
import { prepare, selectTier, tiers } from './lighting'
import { grove } from './grove'
import { channel } from './river'

import { monuments } from './monuments'
import map from './map.json'

export async function createDistrict(r, q = selectTier(r)) {
  const scene = new T.Scene()
  const assets = loadHero(q, add)
  const env = await prepare(r, scene, q)
  const { sin, cos, hypot, atan2, PI } = Math,
    tau = PI * 2
  let seed = 543
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 24),
    orb = new T.SphereGeometry(0.5, 16, 12),
    leaf = new T.DodecahedronGeometry(0.5, 0),
    dummy = new T.Object3D(),
    batches = new Map()
  const mat = new T.MeshStandardMaterial({ roughness: 0.83 }),
    silver = new T.MeshStandardMaterial({ metalness: 0.7, roughness: 0.29 })
  const solids = obstacles()
  const kit = districtKit(scene, env, q)
  const trains = railway(scene, q, kit)
  const lamps = new T.MeshStandardMaterial({
    emissive: 0xffffff,
    emissiveIntensity: 0,
  })
  // Preserve each lamp and rail's instance colour in the night pass.
  lamps.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;',
    )
  }
  const roads = buildRoads(kit, env, lamps)
  let roadway = false
  function add(c, x, y, z, w, h, d, a = 0, g = cube, m = mat, rot = null) {
    if (
      g.type === 'BufferGeometry' &&
      (y === 0 || y === 0.12) &&
      h > 0.3 &&
      w < 4 &&
      d < 4
    )
      solids.box(x, z, 0.42, 0.42, 0, true)
    if (
      !rot &&
      (g === cube || g === round) &&
      y - h / 2 < 1.25 &&
      y + h / 2 > 0.44 &&
      h > 0.04 &&
      y >= 0 &&
      w < 500 &&
      d < 500
    )
      solids.box(x, z, w, d, a, g === round)
    if (roadway) y += grade(z)
    if (m === mat && w > 1 && h > 1 && d > 1) m = env.stone
    const id = [g.id, m.id, Math.floor(x / 300), Math.floor(z / 300)].join('/')
    if (!batches.has(id)) batches.set(id, { g, m, items: [] })
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, a, 0)
    if (rot) dummy.quaternion.copy(rot)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    // Shear the deck and paint along the ramp, keeping posts vertical.
    if (roadway && z > 595 && z < 680 && h <= 1.2) {
      const e = dummy.matrix.elements
      e[1] -= (e[2] * 6) / 85
      e[9] -= (e[10] * 6) / 85
    }
    batches.get(id).items.push([dummy.matrix.clone(), c])
  }
  function line(c, x, z, X, Z, y, h, w, m = mat) {
    add(
      c,
      (x + X) / 2,
      y,
      (z + Z) / 2,
      w,
      h,
      hypot(X - x, Z - z) + 0.08,
      atan2(X - x, Z - z),
      cube,
      m,
    )
  }
  function texture(size, draw) {
    const el = document.createElement('canvas')
    el.width = el.height = size
    draw(el.getContext('2d'), size)
    const t = new T.CanvasTexture(el)
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    return t
  }
  // Preserve the original lot distribution independently of new assets.
  for (let i = 0; i < 65536 + 4900 * 6; i++) rand()
  const plant = grove(add, texture, q)
  function tree(x, z, s = 1) {
    if (z > north(x) - 10 && z < 630) return
    if (!(x > 350 && x < 523 && z > 775 && z < 854)) plant(x, z, s)
    for (let i = 0; i < 6; i++) rand()
  }
  const asphalt = env.sand
  const seg = [],
    bins = new Map(),
    key = (x, z) => Math.floor(x / 32) * 1000 + Math.floor(z / 32)
  function each(a, f) {
    for (let i = 1; i < a.length; i++) f(...a[i - 1], ...a[i])
  }
  function splitGrades(points) {
    const out = [points[0]]
    each(points, (x, z, X, Z) => {
      for (const level of z < Z ? [595, 680] : [680, 595])
        if ((level - z) * (level - Z) < 0)
          out.push([x + ((X - x) * (level - z)) / (Z - z), level])
      out.push([X, Z])
    })
    return out
  }
  for (let [id, type, points] of map.roads)
    each(splitGrades(points), (x, z, X, Z) => {
      const len = hypot(X - x, Z - z)
      if (len < 0.05) return
      const w =
        type === 'motorway'
          ? 11
          : /primary|secondary|trunk/.test(type)
            ? 9
            : type === 'service'
              ? 6
              : 7
      let s = {
        x,
        z,
        X,
        Z,
        len,
        w,
        id,
        type,
        u: (X - x) / len,
        v: (Z - z) / len,
      }
      seg.push(s)
      for (
        let i = Math.floor((Math.min(x, X) - 32) / 32);
        i <= Math.floor((Math.max(x, X) + 32) / 32);
        i++
      )
        for (
          let j = Math.floor((Math.min(z, Z) - 32) / 32);
          j <= Math.floor((Math.max(z, Z) + 32) / 32);
          j++
        ) {
          let k = i * 1000 + j
          if (!bins.has(k)) bins.set(k, [])
          bins.get(k).push(s)
        }
    })
  function gap(x, z, s) {
    let t = Math.max(0, Math.min(s.len, (x - s.x) * s.u + (z - s.z) * s.v))
    return hypot(x - s.x - t * s.u, z - s.z - t * s.v) - s.w / 2
  }
  function legacyGap(x, z) {
    let d = Infinity
    for (let s of bins.get(key(x, z)) || []) d = Math.min(d, gap(x, z, s))
    return d
  }
  const clearance = legacyGap
  function inside(x, z) {
    let yes = false
    each(map.field, (a, b, c, d) => {
      if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) yes = !yes
    })
    return yes
  }
  const shops = [
    'गंगा मेडिकल',
    'PATNA BOOKS',
    'मगध स्वीट्स',
    'BIHAR OPTICS',
    'चाय घर',
    'CITY MART',
    'किराना स्टोर',
    'RAJ MOTORS',
    'बिहार वस्त्र',
    'BAKERY',
    'पटना डेयरी',
    'MOBILE POINT',
    'जनरल स्टोर',
    'BANKIPUR TEA',
    'मिठाई घर',
    'NITRO TYRES',
  ]
  const signs = shops.map((name, i) => {
    const canvas = document.createElement('canvas')
    canvas.width = q < 2 ? 512 : 1024
    canvas.height = canvas.width / 8
    const c = canvas.getContext('2d')
    c.scale(canvas.width / 1024, canvas.width / 1024)
    c.fillStyle = pick(['#82281e', '#005247', '#173351', '#a54617', '#553034'])
    c.fillRect(0, 0, 1024, 128)
    c.fillStyle = '#ede2c8'
    c.fillRect(0, 119, 1024, 3)
    c.font = 'bold 73px Nirmala UI, Arial'
    c.textAlign = 'center'
    c.fillText(name, 398, 86, 710)
    c.fillRect(778, 19, 2, 82)
    c.font = 'bold 25px Arial'
    c.fillText('PATNA', 900, 58)
    c.font = '20px Nirmala UI'
    c.fillText('बिहार   •   ' + (i + 11), 900, 89)
    const t = new T.CanvasTexture(canvas)
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 4
    return new T.MeshStandardMaterial({ map: t, roughness: 0.65 })
  })
  const lots = [],
    detailCells = new Map()
  const glazing = texture(256, (c) => {
    c.fillStyle = '#84898e'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 40; i++) {
      const v = 129 + Math.sin(i * 1.7) * 30
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 4) + ')'
      c.fillRect(i * 6.5, 0, 6.6, 255)
    }
    c.fillStyle = '#d7d6c6'
    c.fillRect(0, 0, 256, 33)
    c.fillStyle = '#292e32'
    for (let i = 1; i < 4; i++) c.fillRect(i * 64, 0, 4, 256)
  })
  const glass = new T.MeshStandardMaterial({
    map: glazing,
    metalness: 0.31,
    roughness: 0.21,
    envMapIntensity: 1.1,
  })
  const metal = new T.MeshStandardMaterial({ metalness: 0.62, roughness: 0.46 })
  const fittings = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.24,
    roughness: 0.57,
  })
  const models = Object.entries(env.parts).map(([name, geometry]) => {
    const mesh = new T.InstancedMesh(geometry, fittings, 1200)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return { name, mesh }
  })
  function moduleAt(name, x, y, z, w, h, d, a) {
    if (name === 'cart') solids.box(x, z, 1.7, 1, a)
    if (name === 'power') solids.box(x, z, 0.35, 0.35, a)
    const k = key(x, z)
    if (!detailCells.has(k)) detailCells.set(k, [])
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, a, 0)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    detailCells.get(k).push([name, dummy.matrix.clone(), x, z])
  }
  let lastTile = ''
  function refresh(x, z, aerial) {
    const i = Math.floor(x / 10),
      j = Math.floor(z / 10),
      tile = [i, j, aerial].join('/')
    if (tile === lastTile) return
    lastTile = tile
    const range = aerial ? 0 : [40, 65, 91, 124][q],
      u = (i + 0.5) * 10,
      v = (j + 0.5) * 10
    const near = []
    for (
      let a = Math.floor((u - range) / 32);
      a <= Math.floor((u + range) / 32);
      a++
    )
      for (
        let b = Math.floor((v - range) / 32);
        b <= Math.floor((v + range) / 32);
        b++
      )
        for (const part of detailCells.get(a * 1000 + b) || [])
          if (hypot(part[2] - u, part[3] - v) < range) near.push(part)
    for (const { name, mesh } of models) {
      mesh.count = 0
      for (const [id, m] of near)
        if (name === id && mesh.count < 1200) mesh.setMatrixAt(mesh.count++, m)
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  function block(x, z, a) {
    const w = 10 + rand() * 5,
      h = pick([10, 13, 16, 19, 22, 25, 31])
    const color = pick([
      0xd4c5ac, 0xcfac8a, 0xefe8d4, 0xc6c8b9, 0x9eada3, 0xe0b396, 0xb9b39e,
      0xc99884,
    ])
    const sign = pick(signs),
      awning = pick([0x833f35, 0xad8039, 0x3a6662]),
      balcony = rand() < 0.65
    const style = Math.abs(Math.round(x + z * 3)) % 4
    const facade = style === 1 ? env.brick : env.plaster
    function part(c, u, y, v, W, H, D, m = mat) {
      add(
        c,
        x + u * cos(a) + v * sin(a),
        y,
        z - u * sin(a) + v * cos(a),
        W,
        H,
        D,
        a,
        cube,
        m,
      )
    }
    function unit(name, u, y, v, W = 1, H = 1, D = 1) {
      moduleAt(
        name,
        x + u * cos(a) + v * sin(a),
        y,
        z - u * sin(a) + v * cos(a),
        W,
        H,
        D,
        a,
      )
    }
    part(style === 1 ? 0xffe8d5 : color, 0, h / 2, 0, w, h, 12, facade)
    part(0x9d9387, 0, 0.4, 0, w + 0.12, 0.8, 12.15, env.stone)
    part(0xb4ab99, 0, h, 0, w + 0.58, 0.32, 12.6, env.stone)
    for (let side of [-1, 1]) {
      part(color, 0, h + 0.51, side * 5.8, w, 0.94, 0.23, env.plaster)
      part(
        color,
        side * (w / 2 - 0.14),
        h + 0.51,
        0,
        0.24,
        0.94,
        11.7,
        env.plaster,
      )
      part(0x88786a, side * (w / 2 - 0.17), h / 2, 6.13, 0.12, h, 0.13, metal)
      part(0x544e47, side * (w / 2 + 0.025), h / 2, 4.1, 0.13, h, 0.11)
    }
    part(color, -2, h + 1.3, -1, 4, 2.8, 4.5, env.stone)
    unit('tank', 2, h + 0.14, 2)
    part(0x202c2c, 0, 1.51, 6.05, w - 0.46, 2.6, 0.15, glass)
    unit('shop', 0, 0.05, 6.13, w / 12)
    part(0xffffff, 0, 3.33, 6.24, w, 1.22, 0.33, sign)
    part(awning, 0, 2.65, 6.74, w, 0.15, 1.5)
    part(awning, 0, 2.49, 7.45, w, 0.26, 0.06)
    part(0xb0a89b, 0, 0.02, 7.95, w, 0.24, 4, env.walk)
    for (let y = 5.5; y < h; y += 3) {
      for (let i = -1; i <= 1; i++)
        part(
          (i + y + style) % 3 < 1 ? 0x354345 : 0x1c262b,
          i * w * 0.31,
          y,
          6.04,
          w * 0.22,
          1.74,
          0.1,
          glass,
        )
      for (let side of [-1, 1])
        for (let k of [-3, 1.6]) {
          part(
            style === 1 ? 0x883d2c : 0x948673,
            side * w * 0.5,
            y,
            k,
            0.21,
            1.91,
            1.67,
          )
          part(0x283338, side * (w / 2 + 0.12), y, k, 0.09, 1.62, 1.33, glass)
          part(0xb9ad99, side * (w / 2 + 0.19), y + 0.99, k, 0.43, 0.1, 1.9)
        }
      part(0xc4bdab, 0, y - 1.29, 6.24, w + 0.14, 0.19, balcony ? 1.35 : 0.68)
      unit('veranda' + style, 0, y, 6, w / 12)
      if ((y + style) % 2 < 1)
        unit('ac', style % 2 ? -1.79 : 1.81, y - 0.35, 6.32)
    }
  }
  function streetDetail(s) {
    const { x, z, X, Z, u, v, w, len } = s,
      a = atan2(u, v)
    function piece(c, t, b, y, width, height, depth, m = mat) {
      add(
        c,
        x + t * u + b * v,
        y,
        z + t * v - b * u,
        width,
        height,
        depth,
        a,
        cube,
        m,
      )
    }
    if (len < 6) return
    for (let side of [-1, 1]) {
      for (let t = 1; t < len; t += 2) {
        const b = side * (w / 2 + 0.12)
        if (
          [-0.91, 0, 0.91].some(
            (k) =>
              clearance(x + (t + k) * u + b * v, z + (t + k) * v - b * u) <
              0.025,
          )
        )
          continue
        piece(
          t % 6 === 1 ? 0x877c6f : 0xb3ac9e,
          t,
          b,
          0.113,
          0.24,
          0.18,
          Math.min(1.97, 2 * (len - t)),
        )
        if (t % 24 === 7) {
          piece(0x262829, t, b - side * 0.37, 0.091, 0.46, 0.017, 0.91, metal)
          for (let k = 0; k < 8; k++)
            piece(
              0x62625c,
              t - 0.37 + k * 0.1,
              b - side * 0.37,
              0.102,
              0.45,
              0.016,
              0.044,
              metal,
            )
        }
      }
      if (w >= 9)
        piece(
          0x928b73,
          len / 2,
          side * (w / 2 - 0.5),
          0.094,
          0.08,
          0.01,
          len - 4,
        )
      if (len > 12 && w < 11 && z > 680) {
        const d = side * (w / 2 + 2.62),
          t = len * 0.51,
          px = x + t * u + d * v,
          pz = z + t * v - d * u
        if (
          clearance(px, pz) > 1.9 &&
          !inside(px, pz) &&
          !(pz < 900 && px < 1050 && px > 360)
        ) {
          if ((Math.floor(x + z) + side) % 3 === 0)
            moduleAt('cart', px, 0.06, pz, 1, 1, 1, a - (side * PI) / 2)
          else if (side === 1)
            moduleAt('power', px, 0.04, pz, 1, 1, 1, a - (side * PI) / 2)
        }
      }
      if (len > 23 && w < 11 && z > 1020) {
        const b = side * (w / 2 + 1.12)
        for (let t = 4; t < len; t += 27) {
          if (clearance(x + t * u + b * v, z + t * v - b * u) < 0.8) continue
          piece(0x776e61, t, b, 3.97, 0.16, 8, 0.16)
          piece(0x3f3934, t, b, 7.65, 1.12, 0.09, 0.08)
          if (t + 27 >= len || q === 0) continue
          for (let offset of [-0.4, 0.1, 0.36])
            for (let j = 0; j < 6; j++) {
              const point = (k) =>
                new T.Vector3(
                  x + (t + 4.5 * k) * u + (b + offset) * v,
                  7.72 - Math.sin((k * PI) / 6) * (0.6 + offset),
                  z + (t + 4.5 * k) * v - (b + offset) * u,
                )
              const from = point(j),
                to = point(j + 1),
                mid = from.clone().lerp(to, 0.5)
              const rot = new T.Quaternion().setFromUnitVectors(
                new T.Vector3(0, 0, 1),
                to.clone().sub(from).normalize(),
              )
              add(
                0x211f1c,
                mid.x,
                mid.y,
                mid.z,
                0.032,
                0.032,
                from.distanceTo(to),
                0,
                cube,
                mat,
                rot,
              )
            }
        }
      }
    }
    if (len > 19) {
      piece(0x989490, len * 0.37, 1.25, 0.085, 1.46, 0.009, 3.15, env.road)
      piece(0xbcb8b4, len * 0.64, -1, 0.086, 1.02, 0.009, 1.94, env.road)
    }
  }
  for (let s of seg) {
    let { x, z, X, Z, u, v, w, len, type } = s
    roadway = true
    streetDetail(s)
    line(0xb9ada0, x, z, X, Z, -0.05, 0.2, w + 3.4, env.walk)
    line(0xeeeeee, x, z, X, Z, 0.02, 0.12, w, env.road)
    add(0xeeeeee, x, 0.02, z, w, 0.115, w, 0, round, env.road)
    add(0xeeeeee, X, 0.02, Z, w, 0.115, w, 0, round, env.road)
    if (w >= 8)
      for (let t = 1; t < len - 2; t += 7)
        line(
          0xbfb89e,
          x + t * u,
          z + t * v,
          x + (t + 2.8) * u,
          z + (t + 2.8) * v,
          0.091,
          0.01,
          0.13,
        )
    roadway = false
    for (let side of [-1, 1]) {
      let dx = v * side,
        dz = -u * side
      for (let t = 5; t < len; t += 16) {
        let px = x + t * u,
          pz = z + t * v,
          bx = px + dx * (w / 2 + 10),
          bz = pz + dz * (w / 2 + 10)
        let tx = px + dx * (w / 2 + 1.4),
          tz = pz + dz * (w / 2 + 1.4)
        if (
          rand() < 0.52 &&
          tz > 689 &&
          clearance(tx, tz) > 1 &&
          !(tz < 680 && tx > 760 && tx < 1100) &&
          !(tz > 940 && tz < 990 && tx > 974 && tx < 1040)
        ) {
          if (rand() < 0.58) tree(tx, tz, 0.65 + rand() * 0.6)
          else {
            add(0x454747, tx, 4, tz, 0.15, 8, 0.15)
            line(0x555555, tx, tz, tx - 2 * dx, tz - 2 * dz, 8, 0.14, 0.22)
            add(0xffefbf, tx - 2 * dx, 7.93, tz - 2 * dz, 0.7, 0.18, 0.7)
          }
        }
        if (
          bz < 680 ||
          inside(bx, bz) ||
          (bx > 318 && bx < 535 && bz < 990) ||
          (bx > 695 && bx < 1040 && bz < 870) ||
          clearance(bx, bz) < 9 ||
          lots.some(([a, b]) => hypot(a - bx, b - bz) < 15)
        )
          continue
        lots.push([bx, bz])
        block(bx, bz, atan2(-dx, -dz))
      }
    }
  }
  // Park and granary
  add(0x96877b, 1000, -1.13, 1660, 6500, 2, 1940, 0, cube, env.walk)
  let lawn = new T.Shape(map.field.map(([x, z]) => new T.Vector2(x, -z)))
  let grass = new T.Mesh(new T.ShapeGeometry(lawn), env.grass)
  grass.rotation.x = -PI / 2
  grass.receiveShadow = true
  scene.add(grass)
  each(map.field, (x, z, X, Z) => {
    if (!(z < 990 && Math.max(x, X) > 995 && Math.min(x, X) < 1032))
      line(0xd1b694, x, z, X, Z, 0.41, 0.8, 0.4, env.stone)
    for (let t = 0; t < hypot(X - x, Z - z); t += 9) {
      let a = atan2(X - x, Z - z),
        u = x + t * sin(a),
        v = z + t * cos(a)
      if (clearance(u, v) > 1 && !(u > 980 && u < 1040 && v < 1000)) {
        add(0xc07846, u, 1, v, 0.55, 2, 0.55)
        tree(u + (1020 - u) * 0.03, v + (1185 - v) * 0.04, 1 + rand() * 0.6)
      }
    }
  })
  monuments({ add, line, cube, round, orb, env, metal, scene })
  // Consume legacy garden seeds to keep the rest of the district identical.
  for (let i = 0; i < 55; i++) {
    let a = i * 2.4,
      x = 449 + 56 * sin(a),
      z = 854 + 45 * cos(a)
    if (clearance(x, z) > 4 && z > 830) for (let j = 0; j < 6; j++) rand()
  }
  solids.box(449, 854, 39, 39, 0, true)
  solids.box(1020, 1185, 13, 13)
  for (const sign of [-1, 1]) {
    const a = -0.303
    solids.box(1013 + sign * 9.8 * cos(a), 964 - sign * 9.8 * sin(a), 8, 1.4, a)
  }
  const animateHero = await buildHero({
    assets,
    scene,
    env,
    q,
    add,
    line,
    metal,
    glass,
    cube,
    orb,
    round,
    clearance,
    inside,
    moduleAt,
    seg,
    field: map.field,
  })
  const ax = 894,
    az = 672,
    red = 0xb85633,
    cream = 0xffdfaa
  add(0xe0c4ae, ax, -0.01, az, 82, 0.12, 44, 0, cube, env.walk)
  for (let j = 0; j < 5; j++)
    add(cream, ax, 0.15 + j * 0.26, az, 44 - j, 0.28, 16 - j)
  for (let side of [-1, 1]) {
    for (let d of [9, 17]) {
      let x = ax + d * side,
        h = d === 9 ? 24 : 14
      add(cream, x, h / 2, az, 4, h, 7, 0, cube, env.plaster)
      for (let k of [-1, 1]) add(red, x + 1.55 * k, h / 2, az, 0.6, h, 7.5)
      for (let y of [2, 3, h - 2, h]) add(red, x, y, az, 5, 0.65, 8)
    }
    add(red, ax + side * 14, 14, az, 12, 1, 8)
  }
  function arch(x, y, radius, width) {
    let s = new T.Shape()
    s.moveTo(-radius, 0)
    s.absarc(0, 0, radius, PI, 0, true)
    s.lineTo(radius, radius + width)
    s.lineTo(-radius, radius + width)
    s.closePath()
    add(
      cream,
      x,
      y,
      az - 3.4,
      1,
      1,
      1,
      0,
      new T.ExtrudeGeometry(s, { depth: 6.8, bevelEnabled: false }),
    )
    for (let i = 0; i <= 48; i++) {
      let a = (i * PI) / 48
      const rot = new T.Quaternion().setFromAxisAngle(
        new T.Vector3(0, 0, 1),
        a - PI / 2,
      )
      add(
        i % 2 ? red : 0xb65d39,
        x + (radius + 0.32) * cos(a),
        y + (radius + 0.32) * sin(a),
        az,
        radius * 0.067,
        0.65,
        7.2,
        0,
        cube,
        env.plaster,
        rot,
      )
    }
  }
  arch(ax, 13, 7, 3)
  arch(ax - 13, 9, 2, 2.7)
  arch(ax + 13, 9, 2, 2.7)
  for (let j = 0; j < 5; j++)
    add(j % 2 ? cream : red, ax, 23 + j * 0.6, az, 25 - j, 0.65, 9)
  add(cream, ax, 25.5, az, 9, 7, 8, 0, orb)
  add(0xd6ac4d, ax, 29, az, 4, 0.6, 4, 0, round)

  for (let i = 0; i < 36; i++) {
    let x = 740 + rand() * 350,
      z = 690 + rand() * 150
    if (clearance(x, z) > 5) tree(x, z)
  }
  // Soft alluvial banks and a variable-width channel

  function ribbon(rows, m, c) {
    let pos = [],
      uv = [],
      ind = []
    rows.forEach(([x, z, y, Z, Y], i) => {
      pos.push(x, y, z, x, Y, Z)
      uv.push(x / 90, z / 90, x / 90, Z / 90)
      let j = i * 2
      if (i) ind.push(j - 2, j - 1, j, j, j - 1, j + 1)
    })
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(ind)
    g.computeVertexNormals()
    let material = m.clone()
    material.onBeforeCompile = m.onBeforeCompile
    material.customProgramCacheKey = m.customProgramCacheKey
    material.side = T.DoubleSide
    if (c) material.color.set(c)
    let obj = new T.Mesh(g, material)
    obj.receiveShadow = true
    scene.add(obj)
  }
  for (const [x, n, , z] of rows) {
    if (x % 15 === 0 && x > -500 && x < 2500) tree(x, n - 24 - rand() * 30, 1.6)
    if (
      x % 10 === 0 &&
      x > -500 &&
      x < 2008 &&
      clearance(x, z + 14) > 5 &&
      !(x > 670 && x < 1130)
    )
      plant(x, z + 14, 0.7 + rand() * 0.6)
  }
  const sail = await shipping(scene, q)
  alluvium(rows, ribbon, env, add, leaf, clearance)
  for (const bar of bars) {
    const [a, , r] = bar
    const sections = Array.from({ length: 81 }, (_, i) => {
      const x = a - r + (i * r) / 40
      return [x, ...section(x, bar)]
    })
    for (const k of [-1, 1]) {
      ribbon(
        sections.map(([x, z, w]) => [
          x,
          z + k * w,
          -2.15,
          z + k * w * 0.75,
          -1.52,
        ]),
        env.sand,
        0xb48f65,
      )
      ribbon(
        sections.map(([x, z, w]) => [x, z + k * w * 0.75, -1.52, z, -0.59]),
        env.sand,
        0xeac590,
      )
    }
  }
  const updateWater = channel(scene, rows, env, q)
  add(0x808258, -1500, -6, 600, 22000, 1, 21000)
  for (let j = 0; j < 6; j++)
    add(0xb89876, 889, -0.2 - j * 0.31, 632 - j * 1.8, 105, 0.45, 2)
  for (let j = 0; j < 90; j++)
    add(0xb8a187, 680 + j * 5, 0.5, 638, 0.32, 1.2, 0.32)
  line(0x696350, 680, 638, 1125, 638, 1, 0.11, 0.12, metal)

  ribbon(
    rows.map(([x, z]) => [x, z - 12, 0, z, -2]),
    asphalt,
    0xb7a178,
  )
  ribbon(
    rows.map(([x, z, y, Z]) => [x, Z, -2, Z + breadth(x), 0]),
    asphalt,
    0xcab083,
  )
  ribbon(
    rows.map(([x, z]) => [x, -9100, 0, z - 12, 0]),
    env.grass,
    0xfffff1,
  )
  ribbon(
    rows.map(([x, z, y, Z]) => [
      x,
      Z + breadth(x),
      0,
      x >= -5 && x <= 2010 ? 760 : 9700,
      0,
    ]),
    env.grass,
    0xfdfdfd,
  )
  ribbon(
    [
      [-6, 2629.9, 0, 9700, 0],
      [2011, 2629.9, 0, 9700, 0],
    ],
    env.grass,
    0xfdfdfd,
  )
  // Carry the existing JP Ganga Path carriageways and their links over the channel.
  for (const { x, z, X, Z, len, w, u, v } of seg) {
    if (Math.min(z, Z) >= 680) continue
    roadway = true
    line(0x847e76, x, z, X, Z, -0.46, 1, w + 3.3, env.stone)
    roadway = false
    for (let t = 10; t < len; t += 26) {
      const px = x + t * u,
        pz = z + t * v,
        h = grade(pz) + 4.8
      add(0xafa89a, px, h / 2 - 5.8, pz, 2.1, h, 2.1, 0, round, env.stone)
    }
    roadway = true
    for (const side of [-1, 1]) {
      const offset = side * (w / 2 + 0.8)
      for (let t = 0; t < len; t += 3) {
        const step = Math.min(3, len - t)
        const px = x + t * u + offset * v,
          pz = z + t * v - offset * u
        const ex = px + step * u,
          ez = pz + step * v
        if (
          Math.min(
            clearance(px, pz),
            clearance(ex, ez),
            clearance((px + ex) / 2, (pz + ez) / 2),
          ) < 0.35
        )
          continue
        add(0x888885, px, 0.55, pz, 0.14, 1.1, 0.14, 0, cube, metal)
        for (const y of [0.48, 0.97])
          line(0xb8b9bc, px, pz, ex, ez, y, 0.15, 0.12, metal)
        if (
          side === 1 &&
          Math.floor((x * u + z * v + t) / 30) !==
            Math.floor((x * u + z * v + t + step) / 30)
        ) {
          add(0x626a76, px, 4, pz, 0.17, 8, 0.17, 0, round, metal)
          line(0x747982, px, pz, px - v * 2, pz + u * 2, 8, 0.13, 0.16, metal)
          add(
            0xffefbc,
            px - v * 2,
            7.9,
            pz + u * 2,
            0.78,
            0.16,
            1.2,
            atan2(u, v),
            cube,
            lamps,
          )
        }
        if (side === 1)
          line(
            [0xff8a2c, 0xfff7e4, 0x24ed99][Math.abs(Math.floor(px / 48)) % 3],
            px,
            pz,
            ex,
            ez,
            0.78,
            0.085,
            0.14,
            lamps,
          )
      }
    }
    roadway = false
  }
  for (let i = 0; i < 50; i++) {
    let x = 750 + i * 11,
      z = 645 + rand() * 185
    if ((x > 830 && x < 950) || clearance(x, z) < 18) continue
    add(0xc8b093, x, 8, z, 19, 16, 20, 0, cube, env.plaster)
    add(0x515e64, x, 10, z, 20, 7, 21, 0, cube, glass)
    for (let j = -4; j <= 4; j++) add(0xc9b49a, x + j * 2, 10, z, 0.32, 8, 21.4)
    add(0xe4d7c6, x, 17, z, 22, 2, 22)
  }
  // Intermediate infill behind commercial frontages
  for (let z = 705; z < 2040; z += 30)
    for (let x = -30; x < 2040; x += 30) {
      if (
        inside(x, z) ||
        clearance(x, z) < 17 ||
        (x > 305 && x < 540 && z < 990) ||
        (x > 690 && x < 1040 && z < 865) ||
        lots.some(([u, v]) => hypot(x - u, z - v) < 21)
      )
        continue
      const h = 8 + rand() * 16
      const local = x >= 330 && x <= 1080 && z < 1030
      const w = local ? 15 + 7 * Math.abs(Math.sin(x * 0.16 + z)) : 22
      const d = local ? 13 + 9 * Math.abs(Math.cos(z * 0.21 - x)) : 21
      const yaw = local ? -0.12 + 0.19 * Math.sin(x - z * 0.16) : 0
      // Derive details from the lot so the district's random sequence stays stable.
      const wall = pick([0xb49377, 0xe9dabc, 0xdbc098, 0xc89578])
      const seed = Math.floor(Math.abs(sin(x * 12.9898 + z * 78.233)) * 65536)
      const style = seed % 4
      const trim = [0xede0c7, wall, 0xb57256, 0xe2d6b9][style]
      const pane = [0x39464a, 0x485658, 0x403b38, 0x344749][style]
      const part = (c, u, y, v, width, height, depth, g = cube, m = mat) =>
        add(
          c,
          x + u * cos(yaw) + v * sin(yaw),
          y,
          z - u * sin(yaw) + v * cos(yaw),
          width,
          height,
          depth,
          yaw,
          g,
          m,
        )
      part(wall, 0, h / 2, 0, w, h, d, cube, env.plaster)
      const floors = Math.round((h - 2) / 3.3)
      const pitch = (h - 2) / floors
      for (let level = 0; level < floors; level++) {
        const y = 2 + (level + 0.5) * pitch
        part(pane, 0, y, 0, w + 0.2, style === 3 ? 1.7 : 1.25, d + 0.2)
        if (style === 0 || (style === 1 && level % 2 === 0))
          part(0xf3dac1, 0, y + 0.9, 0, w + 1, 0.2, d + 1)
      }
      // A single box interrupts the glazing on two opposite faces.
      const bays = [3, 2, 4, 1][style]
      for (let i = 0; i <= bays; i++) {
        const offset = i / bays - 0.5
        const thickness = style === 1 && i === 1 ? 3.6 : 1.25
        part(trim, offset * (w - 1.25), h / 2, 0, thickness, h, d + 0.46)
        part(trim, 0, h / 2, offset * (d - 1.25), w + 0.46, h, thickness)
      }
      part(trim, 0, h, 0, w + 0.84, 0.42, d + 0.84)
      const side = seed & 4 ? 1 : -1
      const rear = seed & 8 ? 1 : -1
      if (style !== 3)
        part(0x585049, side * 4, h + 1.2, -rear * 3, 2, 2, 2, round)
      if (style !== 0) {
        const width = style === 3 ? w * 0.64 : 5
        const u = -side * (w - width) * 0.35
        part(wall, u, h + 1.5, rear * 3, width, 3, 5, cube, env.plaster)
        part(trim, u, h + 3, rear * 3, width + 0.6, 0.22, 5.6)
      }
    }
  await neighbourhoods(scene, kit, roads, env, solids, lamps, plant, clearance)
  const animateStreet = activity(scene, kit, roads, env, plant, solids)
  const rail = await trains
  const trafficState = { trainDistance: Infinity }
  function ground(x, z, height) {
    const d = legacyGap(x, z)
    const road = roads.probe(x, z, height)
    if (
      d < 0 &&
      road &&
      height !== undefined &&
      Math.abs(road.y - height) > 0.65 &&
      Math.abs(grade(z) - height) < 0.25
    )
      return grade(z) + 0.08
    if (road && road.gap <= 1.45 && (road.y > 0.05 || d > 0 || z >= 680))
      return road.y + 0.08
    if (d <= 1.7) return grade(z) + (d <= 0 ? 0.08 : 0.05)
    if (z < north(x)) return Math.min(0, (north(x) - z - 12) / 6)
    if (z < bank(x) + breadth(x)) return shoreHeight(x, z)
    return z < 760 || x < 0 || x > 2008 || z > 2630 || inside(x, z) ? 0 : -0.13
  }
  function contact(x, z, r = 0.94, height) {
    const road = roads.probe(x, z, height)
    const d = legacyGap(x, z)
    if (
      (height === undefined || Math.abs(height - grade(z)) < 0.14) &&
      d <= 0.001
    )
      return solids.contact(x, z, r)
    if (road && road.gap <= 2.5) {
      const wall = roads.barrier(x, z, height, r)
      if (wall && !(d <= 0 && Math.abs(grade(z) - road.y) < 0.6)) return wall
      if (road.gap <= 0.25 && (road.y > 0.6 || d > 0)) return null
    }
    if (z < 680 && d > 1.65 && d < 4) {
      const dx = legacyGap(x - 0.1, z) - legacyGap(x + 0.1, z)
      const dz = legacyGap(x, z - 0.1) - legacyGap(x, z + 0.1)
      const len = hypot(dx, dz)
      if (len > 0.001) return { x: dx / len, z: dz / len, depth: d - 1.65 }
    }
    if (d > 1.65 && z < 1600) {
      const edge = waterContact(x, z, r)
      if (edge) return edge
    }
    return solids.contact(x, z, r)
  }
  const cityTiles = []
  for (let { g, m, items } of batches.values()) {
    let mesh = new T.InstancedMesh(g, m, items.length)
    items.forEach(([matrix, c], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(c))
    })
    mesh.castShadow =
      m !== env.road &&
      m !== env.walk &&
      m !== env.grass &&
      (g !== cube || items.some(([q]) => q.elements[5] > 1))
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    cityTiles.push(mesh)
    scene.add(mesh)
  }

  function update(time, x, z, aerial = false, cx = x, cz = z) {
    animateHero(time, x, z)
    refresh(cx, cz, aerial)
    for (const obj of cityTiles) {
      const { center, radius } = obj.boundingSphere
      obj.visible =
        aerial ||
        hypot(center.x - cx, center.z - cz) - radius < [320, 480, 700, 920][q]
    }
    env.follow(cx, cz)
    kit.stream(cx, cz, aerial)
    trafficState.trainDistance = rail(time, cx, cz)
    animateStreet(time, cx, cz)
    sail.update(time, cx, cz)
    updateWater(time, cz, aerial)
  }
  return {
    scene,
    seg,
    sand,
    trafficState,
    lights: roads.lights,
    skiff: sail.skiff,
    navigable(x, z) {
      if (x < -10990 || x > 7790 || z < north(x) + 7 || z > bank(x) - 7)
        return false
      if (Math.abs(x - 3738) < 4 && z > 662) return false
      if (
        bars.some((bar) => {
          const [v, w] = section(x, bar)
          return w > 0 && Math.abs(z - v) < w + 4
        })
      )
        return false
      if (roads.piers.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 20))
        return false
      for (let i = 0; i <= 36; i++) {
        const [a, b] = setu(i * 123)
        if ((a - x) ** 2 + (b - z) ** 2 < 64) return false
      }
      return true
    },
    contact,
    ground,
    lamps,
    clearance: (x, z) =>
      Math.min(legacyGap(x, z), roads.probe(x, z)?.gap ?? Infinity),
    gap,
    lots,
    env,
    glass,
    update,
    tier: tiers[q],
  }
}
