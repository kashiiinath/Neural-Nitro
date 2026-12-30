import { writeFileSync } from 'node:fs'
import { corridors, metro } from '../../central/patna/routes.js'
import { rows } from '../../central/patna/banks.js'
import core from '../../central/map.json' with { type: 'json' }

const lines = []
const X = (x) => Math.round(760 + x * 0.068),
  Y = (z) => Math.round(583 + z * 0.068)
const coord = ([x, z]) => X(x) + ',' + Y(z)
const path = (points, stroke, width, fill = 'none') =>
  lines.push(
    '<path d="M' +
      points.map(coord).join(' L') +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      width +
      '" fill="' +
      fill +
      '"/>',
  )
lines.push(
  '<svg xmlns="http://www.w3.org/2000/svg" width="1300" height="1170" viewBox="0 0 1300 1170" style="font: 17px Arial,sans-serif" fill="#f4f3e8" stroke-linejoin="round" stroke-linecap="round"><rect width="1300" height="1170" fill="#101d24"/>',
)
for (let x = -11000; x <= 8000; x += 1000)
  path(
    [
      [x, -7300],
      [x, 7800],
    ],
    '#1a2c34',
    1,
  )
for (let y = -7000; y <= 7800; y += 1000)
  path(
    [
      [-11000, y],
      [8000, y],
    ],
    '#1a2c34',
    1,
  )
const river = rows.filter((_, i) => i % 8 === 0)
path(
  [
    ...river.map(([x, , , z]) => [x, z]),
    ...river.reverse().map(([x, z]) => [x, z]),
  ],
  '#498c97',
  1,
  '#215c69',
)
for (const [, , line] of core.roads) path(line, '#85969a', 1.25)
for (const { points, kind } of corridors)
  path(
    points,
    kind === 'flyover'
      ? '#fa8158'
      : kind === 'setu'
        ? '#fed262'
        : kind === 'express'
          ? '#ffb24e'
          : '#c9d6ce',
    kind === 'setu' ? 6 : kind === 'city' ? 2.7 : 4,
  )
path(metro, '#7af2cc', 4)
function label(x, z, name, dx, dy) {
  const a = X(x),
    b = Y(z),
    u = a + dx,
    v = b + dy
  lines.push(
    '<path d="M' +
      a +
      ',' +
      b +
      'L' +
      u +
      ',' +
      v +
      '" stroke="#b9cacf"/><circle cx="' +
      a +
      '" cy="' +
      b +
      '" r="4.5" stroke="#101d24" stroke-width="2" fill="#ffcb63"/><text x="' +
      (u + Math.sign(dx) * 6) +
      '" y="' +
      (v + 5) +
      '" style="paint-order:stroke;stroke:#101d24;stroke-width:5px" text-anchor="' +
      (dx > 0 ? 'start' : 'end') +
      '">' +
      name +
      '</text>',
  )
}
for (const p of [
  [-1202, -6842, 'Pahleja', 36, -9],
  [-2570, -4600, 'JP Setu', 48, 3],
  [-4660, -2667, 'Digha Sands', -38, -30],
  [-3831, -2594, 'Digha', 34, -7],
  [-2240, -1249, 'JP Ganga Path', 51, -23],
  [-3129, 289, 'Atal Path', -62, 0],
  [-7250, 2100, 'Digha – AIIMS', -26, -20],
  [-9340, 7160, 'AIIMS Patna', 31, 17],
  [-3467, 2646, 'Patna Zoo', -33, 37],
  [-2120, 3083, 'Eco Park', -10, 56],
  [260, 2656, 'Patna Junction', 20, 35],
  [449, 854, 'Golghar', -47, -55],
  [894, 672, 'Sabhyata Dwar', -22, -96],
  [1020, 1185, 'Gandhi Maidan', -58, 73],
  [2540, 684, 'Ganga Sands', -18, -124],
  [3738, 723, 'Gandhi Ghat', 38, -55],
  [2341, 864, 'PMCH', 145, 53],
  [2850, 1003, 'Ashok Rajpath', 111, 76],
  [3875, 4714, 'Bhootnath', -13, 49],
  [5198, 4692, 'Zero Mile', 34, -33],
  [5498, 5725, 'Bus terminal', 31, 19],
])
  label(...p)
lines.push(
  '<text x="38" y="50" font-size="27" font-weight="bold">NEURAL NITRO   /   PATNA</text><text x="38" y="80" fill="#9abac1">OPEN WORLD   •   PLAYABLE ROAD NETWORK</text><text x="1210" y="61" font-size="26">↑ N</text><text x="119" y="369" fill="#b7e5e8" letter-spacing="9">GANGA</text>',
)
for (const [i, color, title] of [
  [0, '#fed262', 'Road over rail'],
  [1, '#ffb24e', 'Arterials and ramps'],
  [2, '#fa8158', 'Double-decker'],
  [3, '#7af2cc', 'Metro'],
])
  lines.push(
    '<rect x="1010" y="' +
      (163 + i * 34) +
      '" width="35" height="5" fill="' +
      color +
      '"/><text x="1059" y="' +
      (171 + i * 34) +
      '">' +
      title +
      '</text>',
  )
lines.push(
  '<path d="M1050,1060h136" stroke="white" stroke-width="4"/><text x="1100" y="1050">2 km</text><text x="38" y="1140" fill="#a6bac0">© OpenStreetMap contributors · ODbL · openstreetmap.org/copyright   /   Simplified in-game geometry and illustrative banks</text></svg>',
)
writeFileSync(
  new URL('../../../docs/patna/overview.svg', import.meta.url),
  lines.join('\n'),
)
