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
    fog.color.setHex(
      night ? 0x141f33 : mist ? 0xb8c3c9 : rain ? 0x758592 : 0xb5b6ae,
    )
    scene.backgroundIntensity = night ? 0.035 : rain ? 0.34 : mist ? 0.62 : 0.83
    scene.environmentIntensity = night ? 0.16 : rain ? 0.46 : 0.77
    district.lamps.emissiveIntensity = night ? 1.6 : 0
    district.glass.emissive.setHex(night ? 0x5f4828 : 0)
    env.road.roughness = rain ? 0.38 : roughness
    for (const light of scene.children) {
      if (light instanceof T.DirectionalLight) {
        light.color.setHex(
          night ? 0x96baff : rain || mist ? 0xdfecff : 0xffe2be,
        )
        light.intensity = night ? 0.16 : rain || mist ? 0.58 : 2.85
        light.shadow.needsUpdate = true
      }
      if (light instanceof T.HemisphereLight)
        light.intensity = night ? 0.14 : 0.7
    }
    const rig = new T.Group()
    const headlights = new T.SpotLight(0xfff3cc, 220, 48, 0.59, 0.56, 1.55)
    if (night || rain) rig.add(headlights, headlights.target)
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
      ) {
        fog.density = aerial ? 0.00037 : density
        const s = Math.sin(heading),
          c = -Math.cos(heading)
        const height = district.ground(x, z)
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
