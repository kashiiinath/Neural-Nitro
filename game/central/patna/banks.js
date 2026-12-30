import map from '../map.json' with { type: 'json' }
// The OSM extract describes the channel axis around Bankipur. Blend into
// the Digha and NIT bank traces with two exposed, low-season terraces.
const west = [
  [-11000, -2900],
  [-5966, -3429],
  [-5721, -2542],
  [-5265, -2627],
  [-4940, -2678],
  [-4700, -2730],
  [-4507, -2755],
  [-4156, -2814],
  [-3899, -2820],
  [-3635, -2830],
  [-3440, -2280],
  [-2890, -1780],
  [-2320, -1290],
  [-1820, -820],
  [-1280, -305],
  [-820, 120],
  [-500, 360],
]
const south = [
  ...west,
  ...map.channel
    .filter(([x]) => x > -500 && x <= 2171)
    .map(([x, z]) => [x, z + 19]),
  [2320, 662],
  [2470, 630],
  [2620, 627],
  [2800, 652],
  [3120, 655],
  [3490, 655],
  [3670, 682],
  [3810, 682],
  [4014, 710],
  [4155, 752],
  [5500, 1045],
  [7800, 1550],
]
const north = [
  [-11000, -5250],
  [-5966, -3879],
  [-4510, -4006],
  [-3236, -4706],
  [-2363, -5127],
  [-1772, -5237],
  [-1180, -4900],
  [-980, -3100],
  [-700, -820],
  [-500, -240],
  [0, 163],
  [900, 208],
  [1700, 155],
  [2370, -198],
  [2873, -167],
  [3690, 245],
  [4331, 333],
  [7800, 890],
]
function sample(points, x) {
  const i = points.findIndex(([u]) => u > x)
  if (i <= 0) return points[i === 0 ? 0 : points.length - 1][1]
  const [a, b] = points[i - 1],
    [c, d] = points[i]
  return b + ((d - b) * (x - a)) / (c - a)
}
// Low alluvial bars in the wide reach north of Digha. The same
// longitudinal section excludes boats from the visible shoals.
export const bars = [
  [-2540, -2530, 310, 47],
  [-1910, -2280, 185, 29],
  [-3190, -4260, 194, 34],
]
export const section = (x, [a, z, r, w]) => {
  const f = (x - a) / r
  const half =
    w * Math.max(0, 1 - f * f) ** 0.8 * (1 + 0.1 * Math.sin(x * 0.066))
  return [z + f * 52 + 9 * Math.sin(x * 0.031), half]
}
export const beaches = [-4660, 2540]
export const bank = (x) =>
  sample(south, x) + 1.6 * Math.sin(x * 0.052) + 0.8 * Math.sin(x * 0.19)
export const opposite = (x) =>
  sample(north, x) + 12 * Math.sin(x * 0.023) + 21 * Math.sin(x * 0.007)
export const breadth = (x) =>
  (Math.abs(x - 3738) < 60 ? 16 : 9) +
  Math.max(...beaches.map((u) => Math.max(0, 1 - ((x - u) / 205) ** 2) ** 2)) *
    61
export const sand = (x, z) =>
  breadth(x) > 16 && z >= bank(x) && z < bank(x) + breadth(x)
export const shoreHeight = (x, z) =>
  Math.min(0, -2 + (2 * (z - bank(x))) / breadth(x))
export const rows = Array.from({ length: 3761 }, (_, i) => {
  const x = i * 5 - 11000
  return [x, opposite(x), -2, bank(x), -2]
})
