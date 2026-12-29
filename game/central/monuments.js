import * as T from 'three'
export function monuments({ add, cube, round, orb, env, metal }) {
  const { sin, cos } = Math,
    pi = Math.PI,
    buff = 0xf2d1a6
  // Sabhyata Dwar, articulated courses, frieze, recessed panels and capital
  const x = 894,
    z = 672,
    sandstone = 0xaa5130
  for (let side of [-1, 1]) {
    for (let offset of [9, 17]) {
      let px = x + side * offset,
        h = offset === 9 ? 21 : 11
      for (let back of [-1, 1]) {
        for (let j = 0; j < 2; j++) {
          let w = 2.52 - j * 0.38
          add(
            j ? 0xb67851 : 0x9c472d,
            px,
            (h + 4) / 2,
            z + back * (3.56 + j * 0.055),
            w,
            h - 4 - j * 0.52,
            0.13,
            0,
            cube,
            env.plaster,
          )
        }
        for (let k = 0; k < 13; k++)
          add(
            0xc19766,
            px,
            7 + k * 0.22,
            z + back * 3.71,
            1.64 - (k % 4) * 0.17,
            0.062,
            0.04,
          )
      }
      for (let j = 3; j < h; j += 1.28)
        add(0xd3a676, px, j, z, 4.06, 0.055, 7.14)
    }
    for (let i = 0; i < 12; i++) {
      let px = x + side * (i + 0.5) * 0.95
      add(0xe5b37c, px, 23.91, z, 0.34, 0.28, 9.23)
    }
  }
  for (let j = 0; j < 5; j++)
    add(
      j % 2 ? sandstone : buff,
      x,
      25.7 + j * 0.34,
      z,
      10 - j * 1.34,
      0.39,
      10 - j * 1.34,
      0,
      round,
    )
  for (let face = 0; face < 4; face++) {
    let a = (face * pi) / 2,
      u = sin(a),
      v = cos(a)
    add(0xb6803c, x + u, 30.36, z + v, 1.56, 1.69, 1.67, a, orb, metal)
    add(
      0xb9873f,
      x + u * 1.76,
      30.33,
      z + v * 1.76,
      0.92,
      0.57,
      0.56,
      a,
      orb,
      metal,
    )
    for (let k of [-1, 1]) {
      add(
        0xbd8a43,
        x + u + k * 0.51 * v,
        31.07,
        z + v - k * 0.51 * u,
        0.39,
        0.43,
        0.42,
        a,
        orb,
        metal,
      )
      add(
        0x895b2c,
        x + u * 1.14 + k * 0.36 * v,
        29.64,
        z + v * 1.14 - k * 0.36 * u,
        0.27,
        1.04,
        0.28,
        a,
        round,
        metal,
      )
    }
  }
}
