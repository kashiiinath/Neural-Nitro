import type { Scene, WebGLRenderer, MeshStandardMaterial } from 'three'
export interface District {
  scene: Scene
  glass: MeshStandardMaterial
  tier: string
  env: { road: MeshStandardMaterial }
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
