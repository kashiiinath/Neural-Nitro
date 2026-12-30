import type { Scene, WebGLRenderer, MeshStandardMaterial } from 'three'
export interface District {
  scene: Scene
  glass: MeshStandardMaterial
  tier: string
  env: { road: MeshStandardMaterial }
  lights: number[][]
  skiff: { x: number; z: number; yaw: number; speed: number }
  navigable: (x: number, z: number) => boolean
  trafficState: { trainDistance: number }
  sand: (x: number, z: number) => boolean
  ground: (x: number, z: number, height?: number) => number
  lamps: MeshStandardMaterial
  contact: (
    x: number,
    z: number,
    r?: number,
    height?: number,
  ) => { x: number; z: number; depth: number } | null
  clearance: (x: number, z: number) => number
  update: (
    time: number,
    x: number,
    z: number,
    aerial?: boolean,
    cx?: number,
    cz?: number,
  ) => void
}
export function createDistrict(renderer: WebGLRenderer): Promise<District>
