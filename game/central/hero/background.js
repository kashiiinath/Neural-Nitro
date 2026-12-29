// Only the background seen north of the two civic sites. Cross sections here
// are illustrative, sampled along the existing channel, not mapped high water.
export function alluvium(rows, ribbon, env, add, rock, clearance) {
  const reach = rows.filter(([x]) => x >= 330 && x <= 1070)
  for (const side of [-1, 1]) {
    const sections = reach.map(([x, n, , s]) => {
      const y = side < 0 ? n : s
      const w = Math.min(1, (x - 330) / 35, (1070 - x) / 35)
      const spit =
        w * (1.4 + 1.9 * Math.sin(x * 0.081) + 1.15 * Math.cos(x * 0.159))
      // Join the two old edge vertices at each end.
      return [
        x,
        y + side * spit,
        -2.17,
        y + side * (spit + 1.7),
        -1.42,
        y + side * (6.7 + spit * 0.85),
        -0.48,
        y + side * (side < 0 ? 12 : 9),
        0.006,
        w,
      ]
    })
    for (let k = 0; k < 3; k++) {
      ribbon(
        sections.map((row) => [row[0], ...row.slice(k * 2 + 1, k * 2 + 5)]),
        env.sand,
        [0x745744, 0x92765a, 0xceb58a][k],
      )
    }
    for (const [x, , , , , , , edge, , w] of sections) {
      const extent = w * (7 + 4 * Math.sin(x * 0.046) + 2 * Math.cos(x * 0.19))
      if (extent < 2 || clearance(x, edge + side * extent) < extent + 1)
        continue
      add(
        0xa4ac65,
        x,
        -0.2,
        edge + side * extent,
        11,
        0.57,
        extent * 2,
        0.32,
        rock,
        env.grass,
      )
      if (x % 15 === 0)
        for (let k = 0; k < 5; k++)
          add(
            0x796c5d,
            x + k * 0.52,
            -0.12,
            edge + side * (k % 2),
            1.3,
            0.86,
            0.89,
            k,
            rock,
            env.stone,
          )
    }
  }
}
