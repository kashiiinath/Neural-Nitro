import * as T from 'three'
import { corridors } from './routes'
import { bank, opposite } from './banks'

// Static descriptors stay resident. Allocate instance buffers only for
// nearby cells. The underlying GLB primitives and materials are shared.
export function districtKit(scene, env, q) {
  const tiles = new Map(),
    dummy = new T.Object3D(),
    cube = new T.BoxGeometry()
  const plain = new T.MeshStandardMaterial({ roughness: 0.68 })
  function put(g, m, c, x, y, z, w, d, h, a, slope = 0, near = false) {
    const u = Math.floor(x / 240),
      v = Math.floor(z / 240),
      id = u + ',' + v
    if (!tiles.has(id))
      tiles.set(id, { x: u * 240 + 120, z: v * 240 + 120, groups: new Map() })
    const groups = tiles.get(id).groups,
      key = g.id + '/' + m.id + '/' + near
    if (!groups.has(key)) groups.set(key, { g, m, near, list: [] })
    dummy.position.set(x, y, z)
    dummy.rotation.y = a
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    dummy.matrix.elements[9] = d * slope
    groups.get(key).list.push([dummy.matrix.clone(), c])
  }
  const box = (
    c,
    x,
    y,
    z,
    w,
    h,
    d,
    a = 0,
    m = plain,
    slope = 0,
    near = false,
  ) => put(cube, m, c, x, y, z, w, d, h, a, slope, near)
  function model(name, lib, x, y, z, yaw = 0, near = false, scale = 1) {
    const source = lib.getObjectByName(name)
    if (!source) throw Error('Missing Patna module ' + name)
    source.traverse((o) => {
      if (o.isMesh)
        put(
          o.geometry,
          o.material,
          0xffffff,
          x,
          y,
          z,
          scale,
          scale,
          scale,
          yaw,
          0,
          near,
        )
    })
  }
  let last = ''
  function stream(x, z, aerial) {
    const key = [Math.floor(x / 30), Math.floor(z / 30), aerial].join()
    if (last === key) return
    last = key
    const far = aerial ? 2400 : [530, 705, 935, 1200][q]
    for (const t of tiles.values()) {
      const dist = Math.hypot(x - t.x, z - t.z) - 175
      if (dist > far + 140 && !t.live) continue
      t.live = dist <= far + 140
      for (const batch of t.groups.values()) {
        const { g, m, list, near } = batch,
          limit = near ? (aerial ? -200 : [90, 155, 220, 320][q]) : far
        if (dist <= limit && !batch.mesh) {
          const mesh = (batch.mesh = new T.InstancedMesh(g, m, list.length))
          list.forEach(([matrix, color], i) => {
            mesh.setMatrixAt(i, matrix)
            if (color !== 0xffffff) mesh.setColorAt(i, new T.Color(color))
          })
          mesh.receiveShadow = true
          mesh.castShadow = m !== env.road && m !== env.walk
          mesh.computeBoundingSphere()
          scene.add(mesh)
        } else if (dist > limit + 120 && batch.mesh) {
          batch.mesh.removeFromParent()
          batch.mesh.dispose()
          batch.mesh = null
        }
      }
    }
  }
  return { box, model, stream }
}

export function buildRoads(kit, env, lamps) {
  const { box } = kit,
    grid = new Map(),
    segments = [],
    lights = [],
    piers = []
  const cell = (x, z) => Math.floor(x / 48) * 10000 + Math.floor(z / 48)
  for (const road of corridors) {
    const { points, width, kind } = road
    let chain = 0
    for (let i = 1; i < points.length; i++) {
      const [a, b, h = 0] = points[i - 1],
        [A, B, H = 0] = points[i]
      const len = Math.hypot(A - a, B - b),
        u = (A - a) / len,
        v = (B - b) / len
      const count = Math.ceil(len / 28),
        d = len / count
      for (let j = 0; j < count; j++) {
        const x = a + j * d * u,
          z = b + j * d * v,
          y = h + ((H - h) * j) / count
        const segment = {
          x,
          z,
          y,
          d,
          u,
          v,
          slope: (H - h) / len,
          a: Math.atan2(u, v),
          width,
          kind,
          road,
          chain: chain + j * d,
        }
        segments.push(segment)
        for (let k = -1; k <= 1; k++)
          for (let l = -1; l <= 1; l++) {
            const id = cell(x + (u * d) / 2, z + (v * d) / 2) + k * 10000 + l
            if (!grid.has(id)) grid.set(id, [])
            grid.get(id).push(segment)
          }
      }
      chain += len
    }
  }
  const nearby = (x, z) => grid.get(cell(x, z)) || []
  function probe(x, z, height, exclude = null) {
    let best = null,
      min = Infinity
    for (const s of nearby(x, z)) {
      if (s.road === exclude) continue
      const dx = x - s.x,
        dz = z - s.z
      const t = Math.max(0, Math.min(s.d, dx * s.u + dz * s.v))
      const y = s.y + t * s.slope
      const dh = height === undefined ? 0 : Math.abs(height - y)
      if (dh > 2.75) continue
      const rx = dx - s.u * t,
        rz = dz - s.v * t,
        r = Math.hypot(rx, rz)
      const gap = r - s.width / 2,
        score = gap + dh * 1.6
      if (score < min) {
        best = { gap, y, rx, rz, r, s }
        min = score
      }
    }
    return best
  }
  for (const s of segments) {
    const { x, z, y, d, u, v, a, slope, width, kind, chain, road } = s
    const express = kind === 'express',
      high = kind !== 'city',
      setu = kind === 'setu'
    function piece(c, t, b, h, w, H, D, m, tilt = 0, near = false) {
      box(
        c,
        x + u * t + v * b,
        y + slope * t + h,
        z + v * t - u * b,
        w,
        H,
        D,
        a,
        m,
        tilt,
        near,
      )
    }
    // Deck plates overlap at corners. Shear in local longitudinal space.
    const pad = Math.min(0.85, d * 0.1)
    piece(0xe9e9e6, d / 2, 0, -0.025, width, 0.21, d + pad, env.road, slope)
    if (!setu) {
      piece(
        0xcdbfb0,
        d / 2,
        0,
        high ? -0.56 : -0.095,
        width + 2.6,
        high ? 1.16 : 0.27,
        d + pad,
        high ? env.stone : env.walk,
        slope,
      )
      if (high && y > 1.2 && kind !== 'merge' && d > 10) {
        const h = y + 4
        if (kind === 'flyover') {
          if (y > 5) {
            for (const side of [-1, 1])
              piece(
                0xc6bdac,
                0,
                side * 7,
                -h / 2 - 1.04,
                1.14,
                h,
                1.5,
                env.stone,
              )
            piece(0xbcb5a8, 0, 0, -1.38, 15.4, 0.95, 1.7, env.stone)
          }
        } else if (
          !probe(x, z, undefined, road) ||
          probe(x, z, undefined, road).gap > 3
        ) {
          if (z < bank(x)) piers.push([x, z])
          piece(0xbdb8a9, 0, 0, -h / 2 - 1.04, 2.4, h, 2.8, env.stone)
          piece(0xbcb5a8, 0, 0, -1.38, width * 0.87, 0.95, 2.6, env.stone)
        }
      }
    }
    if (kind === 'merge') continue
    const lanes = width >= 16 ? 4 : 2
    for (let k = 1; k < lanes; k++) {
      if (k === 2) {
        piece(0xf4c374, d / 2, 0, 0.096, 0.19, 0.014, d, undefined, slope)
        continue
      }
      for (let j = Math.ceil(chain / 9) * 9 - chain; j < d; j += 9) {
        const l = Math.min(3.5, d - j)
        piece(
          0xfff9e4,
          j + l / 2,
          width * (k / lanes - 0.5),
          0.097,
          0.155,
          0.014,
          l,
          undefined,
          slope,
        )
      }
    }
    for (const sign of [-1, 1]) {
      const edge = sign * width * 0.5
      piece(
        0xfff4ce,
        d / 2,
        edge - sign * 0.35,
        0.096,
        0.14,
        0.017,
        d,
        undefined,
        slope,
      )
      for (let t = 0; t < d; t += 3) {
        const l = Math.min(d - t, 3),
          k = t + l / 2
        const px = x + u * k + v * edge,
          pz = z + v * k - u * edge,
          py = y + k * slope
        const other = probe(px, pz, py, road)
        if (
          (other && other.gap < 3) ||
          (Math.abs(px) < 4 && pz < 390) ||
          (Math.abs(px - 2008) < 6 && pz < 610)
        )
          continue
        if (high && py > 0.55) {
          piece(
            0xc3bdb1,
            k,
            edge + sign * 0.24,
            0.46,
            0.5,
            0.83,
            l + 0.075,
            env.stone,
            slope,
          )
          piece(
            0x525756,
            k,
            edge + sign * 0.28,
            1.11,
            0.14,
            0.16,
            l + 0.08,
            undefined,
            slope,
          )
          piece(
            0x54595b,
            k,
            edge + sign * 0.28,
            0.95,
            0.085,
            0.4,
            0.09,
            undefined,
            0,
            true,
          )
          piece(
            sign === 1 ? 0xffbe58 : 0xfff2cd,
            k,
            edge,
            0.69,
            0.053,
            0.135,
            0.34,
            lamps,
            slope,
            true,
          )
        } else if (!high) {
          piece(
            0xc0b9ad,
            k,
            edge + sign * 0.67,
            0.09,
            1.29,
            0.18,
            l,
            env.walk,
            slope,
          )
        }
        if (kind === 'flyover' && road.name.startsWith('Lower')) continue
        if (
          Math.floor((chain + t) / 36) !== Math.floor((chain + t + l) / 36) &&
          (high || sign > 0)
        ) {
          const b = edge + sign * 0.49
          piece(0x5d6361, k, b, 4.48, 0.135, 8.9, 0.135)
          piece(0x858886, k, b - sign * 1.22, 8.85, 2.56, 0.13, 0.13)
          piece(0xffe7af, k, b - sign * 2.28, 8.72, 1.12, 0.15, 0.56, lamps)
          lights.push([px - sign * v * 2, py + 8, pz + sign * u * 2])
        }
      }
    }
  }
  function barrier(x, z, height, r) {
    const b = probe(x, z, height)
    if (!b || b.y < 0.55 || b.gap < -r || b.gap > 2.5 || b.s.kind === 'merge')
      return null
    if ((Math.abs(x) < 4 && z < 390) || (Math.abs(x - 2008) < 6 && z < 610))
      return null
    const other = probe(x, z, b.y, b.s.road)
    if (other && other.gap < 0) return null
    return { x: -b.rx / b.r, z: -b.rz / b.r, depth: b.gap + r }
  }
  return { probe, barrier, segments, lights, piers }
}

export function waterContact(x, z, r) {
  const n = opposite(x),
    b = bank(x)
  if (z > b + 3 + r || z < n - 3 - r) return null
  const edge = z > (b + n) * 0.5 ? bank : opposite,
    k = edge === bank ? 1 : -1
  const dx = (edge(x - 0.5) - edge(x + 0.5)) * k,
    len = Math.hypot(dx, 1)
  return { x: dx / len, z: k / len, depth: Math.min(1, Math.abs(z - edge(x))) }
}
