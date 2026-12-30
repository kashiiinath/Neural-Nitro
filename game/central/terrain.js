// All dimensions in metres. The two long approaches rise from the city.
export const grade = (z) => Math.min(6, Math.max(0, ((680 - z) * 6) / 85))
export const north = (x) => 220 + 32 * Math.sin(x / 310) + 16 * Math.cos(x / 86)

// Static ground-level footprints share the renderer's Y rotation and centres.
export function obstacles() {
  const bins = new Map()
  function box(x, z, w, d, yaw = 0, circle = false) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const X = (Math.abs(c * w) + Math.abs(s * d)) / 2 + 2
    const Z = (Math.abs(s * w) + Math.abs(c * d)) / 2 + 2
    const shape = { x, z, c, s, w: w / 2, d: d / 2, circle }
    for (let i = Math.floor((x - X) / 16); i <= Math.floor((x + X) / 16); i++)
      for (
        let j = Math.floor((z - Z) / 16);
        j <= Math.floor((z + Z) / 16);
        j++
      ) {
        const id = i * 1000 + j
        if (!bins.has(id)) bins.set(id, [])
        bins.get(id).push(shape)
      }
  }
  function contact(x, z, r = 0.94) {
    let hit = null
    for (const b of bins.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)) ||
      []) {
      const u = (x - b.x) * b.c - (z - b.z) * b.s,
        v = (z - b.z) * b.c + (x - b.x) * b.s
      let dx = u,
        dz = v,
        limit = r
      if (b.circle) limit += b.w
      else {
        dx -= Math.max(-b.w, Math.min(b.w, u))
        dz -= Math.max(-b.d, Math.min(b.d, v))
      }
      if (dx * dx + dz * dz >= limit * limit) continue
      const distance = Math.hypot(dx, dz)
      if (hit && hit.depth >= limit - distance) continue
      if (distance) {
        dx /= distance
        dz /= distance
      } else if (b.w - Math.abs(u) < b.d - Math.abs(v)) dx = Math.sign(u) || 1
      else dz = Math.sign(v) || 1
      hit = {
        x: dx * b.c + dz * b.s,
        z: dz * b.c - dx * b.s,
        depth: limit - distance,
        shape: b,
      }
    }
    return hit
  }
  return { box, contact }
}
