// Original modular shop-house joinery. Run with Node from this directory.
import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { writeFileSync } from 'node:fs'
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const library = new T.Group()
const finish = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.57,
  metalness: 0.18,
})
const iron = 0x393937,
  cream = 0xe1daca,
  dark = 0x191d21
let pieces = []
function part(color, x, y, z, w, h, d, shape = new T.BoxGeometry(), angle = 0) {
  const g = shape.scale(w, h, d).rotateX(angle).translate(x, y, z)
  const values = new Float32Array(g.attributes.position.count * 3)
  const tint = new T.Color(color)
  for (let i = 0; i < values.length; i += 3) tint.toArray(values, i)
  g.setAttribute('color', new T.BufferAttribute(values, 3))
  pieces.push(g)
}
function save(name) {
  const mesh = new T.Mesh(mergeGeometries(pieces), finish)
  mesh.name = name
  library.add(mesh)
  pieces = []
}
for (let style = 0; style < 4; style++) {
  const paint = [0xf1ebdc, 0x614135, 0x506867, 0x353537][style]
  for (let i = -1; i <= 1; i++) {
    const x = i * 3.72
    for (let y of [-0.89, 0.89]) part(paint, x, y, 0.16, 2.86, 0.1, 0.19)
    for (let k of [-1, -0.33, 0.33, 1])
      part(paint, x + k * 1.34, 0, 0.16, 0.07, 1.78, 0.2)
    part(paint, x, 0.49, 0.19, 2.7, 0.05, 0.1)
    part(cream, x, -0.98, 0.22, 3, 0.1, 0.46)
    if (style === 2 || i === style - 1) {
      part(cream, x, 0.99, 0.44, 3.24, 0.11, 1.05)
      for (let j = 0; j < 6; j++)
        part(paint, x - 1.56 + j * 0.11, 0, 0.35, 0.045, 1.95, 0.74)
    }
  }
  // front balcony
  const width = [10.9, 6.96, 3.46, 7.3][style],
    off = [0, -1.88, 3.72, 1.86][style]
  part(cream, off, -1.22, 0.69, width, 0.17, 1.55)
  for (let y of [-1.03, -0.67, -0.22])
    part(iron, off, y, 1.4, width, 0.048, 0.048)
  for (let s of [-1, 1])
    for (let y of [-1.03, -0.22])
      part(iron, off + (s * width) / 2, y, 0.74, 0.046, 0.05, 1.34)
  for (let j = 0; j <= width; j += 0.34)
    part(iron, off - width / 2 + j, -0.66, 1.4, 0.026, 0.97, 0.03)
  for (let k = 0; k < 3; k++)
    part(0x7f563b, off - width * 0.28 + k * 0.38, -0.98, 0.99, 0.32, 0.3, 0.32)
  save('veranda' + style)
}
// Circular fan and louvered compressor
part(0xd5cfc0, 0, 0, 0, 0.94, 0.64, 0.42)
part(
  dark,
  -0.13,
  0,
  0.218,
  0.53,
  0.018,
  0.53,
  new T.CylinderGeometry(0.5, 0.5, 1, 20),
  Math.PI / 2,
)
for (let i = 0; i < 13; i++)
  part(0xa6aaa3, 0, -0.265 + i * 0.043, 0.236, 0.84, 0.014, 0.02)
part(iron, 0, -0.36, 0, 1, 0.055, 0.52)
save('ac')
for (let i of [-1, 1]) {
  part(iron, i * 5.8, 1.3, 0.13, 0.09, 2.65, 0.1)
  for (let j = 0; j < 3; j++)
    part(0x655c4c, i * (1.1 + j * 1.5), 1.26, 0.16, 0.08, 2.5, 0.1)
  part(cream, i * 0.12, 1.2, 0.26, 0.045, 0.5, 0.055)
  part(0x888476, i * 4.47, 1.24, 0.19, 2.38, 2.5, 0.12)
  for (let j = 0; j < 24; j++)
    part(0x4b4944, i * 4.47, 0.08 + j * 0.102, 0.27, 2.38, 0.028, 0.04)
  part(iron, i * 3.18, 1.25, 0.18, 0.14, 2.5, 0.3)
}
part(0x9e968b, 0, 0.13, 0.51, 7, 0.22, 1.2)
part(iron, 0, 2.43, 0.23, 12, 0.12, 0.3)
save('shop')
const cylinder = () => new T.CylinderGeometry(0.5, 0.5, 1, 18)
part(0x22282b, 0, 1, 0, 1.62, 1.85, 1.62, cylinder())
for (let j = 0; j < 7; j++)
  part(iron, 0, 0.25 + j * 0.24, 0, 1.7, 0.065, 1.7, cylinder())
part(dark, 0, 1.96, 0, 0.83, 0.17, 0.83, cylinder())
part(cream, 1.02, 0.8, 0, 0.065, 1.6, 0.065)
part(cream, 0.88, 1.6, 0, 0.35, 0.06, 0.06)
save('tank')
// A roadside fruit cart with a striped cloth shade.
part(0x426569, 0, 0.85, 0, 2.1, 0.15, 0.9)
for (let side of [-1, 1]) {
  for (let z of [-0.43, 0.43]) {
    part(
      0x1e2220,
      side * 0.69,
      0.4,
      z,
      0.71,
      0.072,
      0.71,
      cylinder(),
      Math.PI / 2,
    )
    part(
      0x889799,
      side * 0.69,
      0.4,
      z * 1.09,
      0.54,
      0.035,
      0.54,
      cylinder(),
      Math.PI / 2,
    )
    part(iron, side * 0.98, 1.52, z, 0.04, 1.47, 0.04)
  }
  part(0x90573c, 0, 1, side * 0.42, 2.12, 0.24, 0.07)
}
for (let i = 0; i < 12; i++)
  part(
    i % 2 ? 0x9b4a32 : 0xecd6b7,
    -1.1 + i * 0.2,
    2.31,
    0,
    0.2,
    0.06,
    1.25,
    undefined,
    0.13,
  )
for (let i = -5; i <= 5; i++)
  for (let j = -2; j <= 2; j++)
    part(
      i < 0 ? 0xc38127 : 0x71833d,
      i * 0.17,
      1.11 + (2 - Math.abs(j)) * 0.047,
      j * 0.15,
      0.19,
      0.19,
      0.21,
      new T.SphereGeometry(0.5, 6, 4),
    )
save('cart')
// Steel shutters and a utility cabinet
part(0x637572, 0, 1.02, 0, 1.4, 1.88, 0.6)
part(0x575d59, 0, 2, 0, 1.5, 0.15, 0.72)
for (let side of [-1, 1]) {
  part(0x737e75, side * 0.33, 1, 0.34, 0.62, 1.75, 0.06)
  for (let i = 0; i < 7; i++)
    part(dark, side * 0.33, 0.42 + i * 0.055, 0.38, 0.44, 0.024, 0.015)
  part(iron, side * 0.09, 1.16, 0.39, 0.035, 0.22, 0.04)
}
save('power')
writeFileSync(
  new URL('./fronts.glb', import.meta.url),
  new Uint8Array(
    await new GLTFExporter().parseAsync(library, { binary: true }),
  ),
)
