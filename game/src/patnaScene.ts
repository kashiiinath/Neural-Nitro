import * as T from 'three'
import { createDistrict, type District } from '../central/world'
import type { Options } from './patnaMap'

function settings(r: T.WebGLRenderer) {
  const { toneMapping, toneMappingExposure } = r
  const { type, enabled } = r.shadowMap
  return () => {
    Object.assign(r, { toneMapping, toneMappingExposure })
    Object.assign(r.shadowMap, { type, enabled })
  }
}
// Retain one immutable set of district assets per renderer, never the player's car or weather rig.
const scenes = new WeakMap<
  T.WebGLRenderer,
  { district: District; apply: () => void; roughness: number }
>()
export async function openDistrict(r: T.WebGLRenderer, options: Options) {
  const restore = settings(r)
  try {
    let entry = scenes.get(r)
    if (!entry) {
      const district = await createDistrict(r)
      entry = {
        district,
        apply: settings(r),
        roughness: district.env.road.roughness,
      }
      scenes.set(r, entry)
    }
    entry.apply()
    const { district, roughness } = entry
    const { scene, env } = district
    const { night, weather } = options
    const rain = weather === 'Rain',
      mist = weather === 'Fog'
    const fog = scene.fog as T.FogExp2
    const density = mist ? 0.013 : rain ? 0.005 : 0.00205
    env.road.roughness = rain ? 0.38 : roughness
    const rig = new T.Group()
    const headlights = new T.SpotLight(0xfff3cc, 220, 48, 0.59, 0.56, 1.55)
    rig.add(headlights, headlights.target)
    const sun = scene.children.find(
      (o) => o instanceof T.DirectionalLight,
    ) as T.DirectionalLight
    sun.shadow.needsUpdate = true
    const sky = scene.children.find(
      (o) => o instanceof T.HemisphereLight,
    ) as T.HemisphereLight
    const dayFog = new T.Color(mist ? 0xb8c3c9 : rain ? 0x758592 : 0xb5b6ae)
    const moon = new T.Color(0x96baff),
      dark = new T.Color(0x141f33)
    const daylight = new T.Color(rain || mist ? 0xdfecff : 0xffe2be)
    const pools = Array.from(
      { length: district.tier === 'low' ? 0 : 3 },
      () => new T.PointLight(0xffc887, 0, 22, 1.7),
    )
    rig.add(...pools)
    let lastX = Infinity,
      lastZ = Infinity
    function lighting(t: number, x: number, z: number) {
      const day = T.MathUtils.smoothstep(
        Math.cos((t * Math.PI) / 600) * (night ? -1 : 1),
        -0.46,
        0.46,
      )
      scene.backgroundIntensity = T.MathUtils.lerp(
        0.035,
        rain ? 0.34 : mist ? 0.62 : 0.83,
        day,
      )
      scene.environmentIntensity = T.MathUtils.lerp(
        0.16,
        rain ? 0.46 : 0.77,
        day,
      )
      fog.color.copy(dark).lerp(dayFog, day)
      sun.color.copy(moon).lerp(daylight, day)
      sun.intensity = T.MathUtils.lerp(0.16, rain || mist ? 0.58 : 2.85, day)
      sky.intensity = 0.14 + day * 0.56
      district.lamps.emissiveIntensity = (1 - day) * 2.2
      district.glass.emissive.setHex(0x5f4828).multiplyScalar(1 - day)
      headlights.intensity = rain ? 220 : 220 * (1 - day)
      if (day < 1 && Math.hypot(x - lastX, z - lastZ) > 8) {
        lastX = x
        lastZ = z
        const nearest = district.lights.filter(
          (l) => Math.abs(l[0] - x) < 98 && Math.abs(l[2] - z) < 98,
        )
        const distance = (l: number[]) => Math.hypot(l[0] - x, l[2] - z)
        nearest.sort((a, b) => distance(a) - distance(b))
        pools.forEach((l, i) =>
          l.position.fromArray(nearest[i] ?? [0, -200, 0]),
        )
      }
      for (const l of pools) l.intensity = 280 * (1 - day)
    }
    const streaks = rain
      ? new T.LineSegments(
          new T.BufferGeometry(),
          new T.LineBasicMaterial({
            color: 0xcceaff,
            transparent: true,
            opacity: 0.38,
            depthWrite: false,
          }),
        )
      : null
    if (streaks) {
      const drops = []
      for (let i = 0; i < 1500; i++) {
        const x = Math.random() * 38 - 19,
          y = Math.random() * 24 - 12,
          z = Math.random() * 38 - 19
        drops.push(x, y, z, x - 0.04, y + 0.52, z)
      }
      streaks.geometry.setAttribute(
        'position',
        new T.Float32BufferAttribute(drops, 3),
      )
      streaks.frustumCulled = false
      rig.add(streaks)
    }
    scene.add(rig)
    lighting(0, 0, 0)
    return {
      district,
      update(
        t: number,
        cam: T.Camera,
        x: number,
        z: number,
        heading: number,
        aerial: boolean,
        dt: number,
        deck?: number,
      ) {
        lighting(t, x, z)
        fog.density = aerial ? 0.00037 : density
        const s = Math.sin(heading),
          c = -Math.cos(heading)
        const height = district.ground(x, z, deck)
        headlights.position.set(x + s * 2, height + 1.05, z + c * 2)
        headlights.target.position.set(x + s * 14, height + 0.15, z + c * 14)
        if (streaks) {
          streaks.position.copy(cam.position)
          const a = streaks.geometry.getAttribute('position')
          for (let i = 0; i < a.count; i += 2) {
            let y = a.getY(i) - dt * 23
            if (y < -12) y += 24
            a.setY(i, y)
            a.setY(i + 1, y + 0.52)
          }
          a.needsUpdate = true
        }
        district.update(t, x, z, aerial, cam.position.x, cam.position.z)
      },
      dispose() {
        rig.removeFromParent()
        streaks?.geometry.dispose()
        streaks?.material.dispose()
        restore()
      },
    }
  } catch (error) {
    restore()
    throw error
  }
}
export type PatnaScene = Awaited<ReturnType<typeof openDistrict>>
