import * as T from 'three'
import type { District } from '../central/world'

// A bounded trail pool. Puffs and both tyre prints share the same ground probe.
export class SandTrail {
  private marks = new T.InstancedMesh(
    new T.PlaneGeometry(0.24, 0.68),
    new T.MeshBasicMaterial({
      color: 0x6d492a,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    320,
  )
  private dust = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.11),
    new T.MeshBasicMaterial({
      color: 0xecc889,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
    }),
    80,
  )
  private sample = new T.Object3D()
  private cursor = 0
  private last = new T.Vector3(Infinity, 0, 0)
  private grains = Array.from({ length: 80 }, () => ({
    x: 0,
    y: 0,
    z: 0,
    age: 1,
  }))
  constructor(private district: District) {
    district.scene.add(this.marks, this.dust)
    this.marks.frustumCulled = this.dust.frustumCulled = false
    this.reset()
  }
  reset() {
    this.marks.count = this.dust.count = this.cursor = 0
    this.last.x = Infinity
    this.grains.forEach((g) => (g.age = 1))
  }
  update(x: number, z: number, yaw: number, dt: number) {
    const obj = this.sample,
      { ground, sand } = this.district
    if (sand(x, z) && Math.hypot(x - this.last.x, z - this.last.z) > 0.49) {
      this.last.set(x, 0, z)
      for (const offset of [-0.82, 0.82]) {
        const a = x + offset * Math.cos(yaw) - 1.4 * Math.sin(yaw),
          b = z + offset * Math.sin(yaw) + 1.4 * Math.cos(yaw)
        if (!sand(a, b)) continue
        const y = ground(a, b)
        obj.position.set(a, y + 0.033, b)
        obj.scale.setScalar(1)
        obj.quaternion.setFromUnitVectors(
          new T.Vector3(0, 0, 1),
          new T.Vector3(
            ground(a - 0.5, b) - ground(a + 0.5, b),
            1,
            ground(a, b - 0.5) - ground(a, b + 0.5),
          ).normalize(),
        )
        obj.rotateZ(-yaw)
        obj.updateMatrix()
        this.marks.setMatrixAt(this.cursor % 320, obj.matrix)
        this.grains[this.cursor % 80] = { x: a, y: y + 0.09, z: b, age: 0 }
        this.marks.count = Math.min(320, ++this.cursor)
        this.marks.instanceMatrix.needsUpdate = true
      }
    }
    this.dust.count = 0
    for (const g of this.grains) {
      if ((g.age += dt) > 0.52) continue
      obj.position.set(g.x + g.age * 0.6, g.y + g.age, g.z)
      obj.scale.setScalar(1.45 * Math.sin(g.age * 6))
      obj.updateMatrix()
      this.dust.setMatrixAt(this.dust.count++, obj.matrix)
    }
    if (this.dust.count) this.dust.instanceMatrix.needsUpdate = true
  }
  dispose() {
    for (const o of [this.marks, this.dust]) {
      o.removeFromParent()
      o.geometry.dispose()
      o.material.dispose()
      o.dispose()
    }
  }
}
