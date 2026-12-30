import core from '../map.json' with { type: 'json' }
// Local east / south metres from 85.135 E, 25.628 N. Heights are the
// deck surface minus 8 cm. See the source way register in production.
const end = (id, side = -1) => core.roads.find((r) => r[0] === id)[2].at(side)
export const corridors = []
export const stops = []
function road(name, width, points, kind = 'city') {
  corridors.push({ name, width, points, kind })
}
function stop(name, photo, [x, z, y = 0], [X, Z]) {
  stops.push({ name, photo, x, z, y, heading: Math.atan2(X - x, z - Z) })
}
export const span = 123,
  length = 36 * span
export const axis = Math.atan2(2683, 3711)
export function setu(s, offset = 0) {
  return [
    -3928 + s * Math.sin(axis) + offset * Math.cos(axis),
    -2721 - s * Math.cos(axis) + offset * Math.sin(axis),
    20,
  ]
}
const junction = [-3831, -2594, 6],
  digha = [-4508, -2554, 6],
  cross = [-4508, -2678, 6]
const west = [-29, 347, 6],
  east = [2100, 571, 6]
const beach = [2540, 713],
  ghat = [3738, 723],
  eastEnd = [3830, 650, 6]
const marineWest = [
  west,
  [-320, 292, 6],
  [-465, 273, 6],
  [-531, 257, 6],
  [-585, 233, 6],
  [-705, 151, 6],
  [-800, 113, 6],
  [-870, 63, 6],
  [-970, -27, 6],
  [-1510, -544, 6],
  [-1735, -763, 6],
  [-2240, -1249, 6],
  [-2371, -1368, 6],
  [-2721, -1660, 6],
  [-3491, -2298, 6],
  [-3642, -2430, 6],
  [-3776, -2551, 6],
  junction,
  [-3890, -2637, 2],
  [-3958, -2678, 0],
  [-4000, -2713, 1],
  [-4140, -2720, 6],
  cross,
  [-4937, -2570, 6],
]
for (const id of [1206596734, 1206596735])
  road(
    'West merge',
    12,
    [[...end(id, id === 1206596734 ? -1 : 0), 6], west],
    'merge',
  )
for (const id of [1353366840, 1353366841, 1272608090])
  road(
    'East merge',
    12,
    [[...end(id, id === 1353366840 ? -1 : 0), 6], east],
    'merge',
  )
road('JP Ganga Path', 22, marineWest, 'express')
const slip = [2341, 583, 6],
  turn = [3569, 621, 6]
road(
  'JP Ganga Path',
  22,
  [east, slip, [2611, 594, 6], [2887, 602, 6], turn, [3656, 625, 6], eastEnd],
  'express',
)
road('Digha link', 13, [cross, digha, [-4306, -2362, 2]], 'ramp')
road(
  'JP Setu approach',
  11,
  [
    digha,
    [-4380, -2537, 10],
    [-4307, -2535, 13],
    [-4218, -2541, 16],
    [-4124, -2552, 19],
    [-4070, -2570, 20],
    [-4042, -2588, 20],
    [-4006, -2620, 20],
    setu(0),
  ],
  'ramp',
)
road(
  'JP Setu',
  11,
  Array.from({ length: 37 }, (_, i) => setu(i * span)),
  'setu',
)
road(
  'Pahleja',
  11,
  [
    setu(length),
    setu(length + 150),
    [-1233, -6471, 19],
    [-1227, -6524, 17],
    [-1244, -6644, 11],
    [-1250, -6718, 7],
    [-1231, -6795, 3],
    [-1202, -6842],
    [-1091, -6968],
    [-1037, -7040],
  ],
  'ramp',
)
stop('JP Setu', 'setu', setu(123), setu(246))
stop('Pahleja', 'setu', [-1202, -6842], [-1231, -6795])
stop('Marine Drive', 'marine', marineWest[12], marineWest[11])
const sandWest = [-4660, -2667]
road(
  'Digha strand',
  8,
  [digha, [-4540, -2578, 4.2], [-4587, -2602, 1.9], sandWest],
  'ramp',
)
road(
  'River access',
  9,
  [slip, [2382, 607, 5], [2431, 671, 2.3], [2480, 707], beach],
  'ramp',
)
road(
  'Ghat approach',
  10,
  [eastEnd, [3875, 687, 3.6], [3873, 717, 2], [3840, 732], ghat],
  'ramp',
)
road('Promenade', 9, [beach, [2850, 710], [3250, 708], [3550, 718], ghat])
stop('Digha Sands', 'beach', sandWest, [-4660, -2700])
stop('Ganga Sands', 'beach', beach, [2540, 640])
stop('Gandhi Ghat', 'ghat', ghat, [3738, 680])
const station = [216, 2570],
  zoo = [-3467, 2646],
  eco = [-2120, 3083],
  aiims = [-9340, 7160],
  bailey = [-1792, 2315],
  rblock = [-932, 3097]
road('Fraser Road', 13, [end(140119499), [278, 2242], [247, 2381], station])
road('Station Road', 13, [
  station,
  [25, 2590],
  [-200, 2720],
  [-514, 2840],
  rblock,
])
road('Bailey Road', 18, [
  end(1537504299, 0),
  [-265, 1919],
  [-479, 1917],
  [-636, 1900],
  [-929, 1930],
  [-1055, 1971],
  [-1236, 2050],
  [-1549, 2190],
  bailey,
  [-2012, 2454],
  [-2319, 2662],
  [-2394, 2689],
  [-2832, 2676],
  zoo,
  [-3765, 2639],
  [-3987, 2630],
  [-4550, 2570],
])
road('Zoo entrance', 9, [zoo, [-3467, 2694]])
road('Strand Road', 10, [
  [-2394, 2689],
  [-2280, 2862],
  eco,
  [-1846, 3154],
  [-1534, 2786],
])
road(
  'Atal Path',
  20,
  [
    rblock,
    [-1088, 3126],
    [-1247, 3064],
    [-1408, 2948],
    [-1534, 2786],
    bailey,
    [-2196, 1761],
    [-2494, 1290, 7],
    [-2872, 697, 7],
    [-3129, 289],
    [-3452, -226, 7],
    [-3744, -686, 7],
    [-4196, -1426],
    [-4254, -1638, 4],
    [-4288, -1982, 7],
    [-4312, -2213, 7],
    [-4340, -2303, 4],
    [-4333, -2338, 3],
    [-4306, -2362, 2],
    [-4180, -2405, 0],
    [-4110, -2428, 0],
    junction,
  ],
  'express',
)
road(
  'Digha AIIMS elevated road',
  17,
  [
    marineWest.at(-1),
    [-5414, -2456, 7],
    [-5453, -2324, 7],
    [-5527, -2101, 7],
    [-6866, 1133, 7],
    [-7244, 2063, 7],
    [-7405, 2436, 7],
    [-7524, 2780, 7],
    [-7903, 4230, 7],
    [-8137, 5198, 7],
    [-8219, 5414, 7],
    [-8395, 5562, 6],
    [-8508, 5716],
    [-8810, 6390],
    [-9180, 7010],
    aiims,
    [-9600, 7168],
  ],
  'express',
)
stop('Patna Junction', 'junction', station, [260, 2800])
stop('Patna Zoo', 'zoo', zoo, [-3467, 2694])
stop('Eco Park', 'park', eco, [-2170, 3290])
stop('Atal Path', 'atal', [-2494, 1290, 7], [-2872, 697])
stop('AIIMS Patna', 'aiims', aiims, [-9340, 7230])

// Ashok Rajpath. Use distinct node heights at the stacked section.
const kargil = end(28736903, 0),
  bn = end(1494509885),
  college = [3111, 1079],
  science = [3655, 1226],
  pmch = [2341, 864]
const spine = [
  [1906, 948],
  [2013, 937],
  [2087, 915],
  [2167, 909],
  [2272, 913],
  [2341, 919],
  [2462, 940],
  [2668, 969],
  [2850, 1003],
  [2974, 1024],
  [3107, 1066],
]
const level = (a, h) => a.map(([x, z]) => [x, z, h])
road('Ashok Rajpath', 10, [
  end(28736903),
  ...spine.slice(2).map(([x, z]) => [x, z + 9]),
  college,
  [3298, 1117],
  science,
  [3799, 1259],
])
road('PMCH gate', 9, [[2341, 928], pmch, [2341, 745], beach])
road('NIT Road', 10, [science, [3710, 1021], [3740, 820], ghat])
road(
  'Upper · Science College',
  9,
  [
    kargil,
    [1488, 1010, 3],
    [1589, 994, 8],
    [1718, 979, 14],
    ...level(spine, 14),
    [3298, 1117, 12],
    [3460, 1170, 5],
    science,
  ],
  'flyover',
)
road(
  'Lower · Gandhi Maidan',
  9,
  [
    bn,
    [1712, 990, 4],
    [1818, 972, 7],
    ...level(spine.slice(0, 8), 7),
    [2850, 1007, 6],
    [2974, 1031, 3],
    college,
  ],
  'flyover',
)
stop('PMCH', 'pmch', pmch, [2450, 833])
stop('Upper flyover', 'flyover', [2013, 937, 14], [2087, 915])
stop('Lower flyover', 'flyover', [2462, 940, 7], [2341, 919])
export const metro = [
  [3875, 4714],
  [4587, 4708],
  [4774, 4693],
  [5198, 4692],
  [5489, 4690],
  [5538, 4697],
  [5596, 4728],
  [5620, 4754],
  [5638, 4793],
  [5644, 4861],
  [5638, 4932],
  [5572, 5329],
  [5525, 5622],
  [5498, 5725],
]
road('Kankarbagh', 16, [
  end(37121503, 0),
  [1430, 2270],
  [1390, 2770],
  [1840, 2950],
  [2303, 3131],
  [2219, 3780],
  [2220, 4361],
  [2342, 4751],
  [2474, 4839],
  [3292, 4764],
  [3569, 4715],
  [3875, 4742],
  [5198, 4722],
  [5480, 4720],
  [5605, 4780],
  [5614, 4861],
  [5500, 5622],
  [5470, 5725],
])
stop('Bhootnath Metro', 'metro', [3875, 4742], [3875, 4709])
