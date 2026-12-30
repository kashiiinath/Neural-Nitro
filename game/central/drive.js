import * as T from 'three'
import { motor } from '../src/motorpool'
import { selectTier, tiers } from './lighting'
import { createDistrict } from './world'
const { sin, cos, hypot, atan2, PI } = Math
const r = new T.WebGLRenderer({ antialias: true }),
  cam = new T.PerspectiveCamera(62, 1, 0.15, 4800)
const q = selectTier(r)
document.body.append(r.domElement)
function resize() {
  r.setPixelRatio(
    Math.min(
      [0.62, 0.83, 1, 1.4][q],
      devicePixelRatio,
      Math.sqrt(4300000 / (innerWidth * innerHeight)),
    ),
  )
  r.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
onresize = resize
resize()
const { scene, seg, contact, ground, clearance, gap, lots, update } = await createDistrict(r, q)
const model = motor(0, 0xb62715),
  car = model.root
scene.add(car)
let travel = 0
const views = [
  ['Golghar', 409, 806, 449, 854],
  ['Maidan', 1010, 951, 1020, 1185],
  ['Dwar', 857, 645, 894, 672],
  ['River', 920, 510, 837, 615],
  ['Street', 1610, 1100, 0, 0],
  ['Aerial', 1000, 1000, 0, 0],
]
let x,
  z,
  yaw,
  v,
  index = 0,
  look = false,
  keys = {},
  last = 0
let cameraStudy = null
const studies = {
  close: [
    [439, 3, 820],
    [449, 14, 854],
  ],
  facade: [
    [483, 2.2, 811],
    [485, 7, 787],
  ],
  road: [
    [468, 1.4, 815],
    [492, 2.4, 822],
  ],
  aerial: [
    [695, 490, 1150],
    [712, 0, 900],
  ],
  memorial: [
    [1000, 2, 1156],
    [1020, 8, 1185],
  ],
}
function inspect(name) {
  if (!studies[name]) return
  reset(name === 'memorial' ? 1 : 0)
  cameraStudy = studies[name]
  document.body.classList.add('study')
  scene.fog.density = name === 'aerial' ? 0.00048 : 0.00205
  if (name === 'aerial') {
    cam.near = 20
    cam.updateProjectionMatrix()
  }
}
function reset(i) {
  cameraStudy = null
  document.body.classList.remove('study')
  cam.near = i === 5 ? 100 : 0.35
  cam.updateProjectionMatrix()
  index = i
  let [, a, b] = views[i],
    s = seg.reduce((u, t) => (gap(a, b, t) < gap(a, b, u) ? t : u))
  let d = Math.max(0, Math.min(s.len, (a - s.x) * s.u + (b - s.z) * s.v))
  x = s.x + d * s.u
  z = s.z + d * s.v
  yaw = atan2(s.u, s.v)
  if (i === 0 && s.u < 0) yaw += PI
  v = 0
  look = i < 4
  car.visible = i !== 5
  scene.fog.density = i === 5 ? 0.00037 : 0.00205
}
views.forEach(([label], i) => {
  let b = document.createElement('button')
  b.textContent = i + 1 + ' ' + label
  b.onclick = () => reset(i)
  document.querySelector('#views').append(b)
})
const extra = document.createElement('select')
extra.setAttribute('aria-label', 'Hero area cameras')
extra.add(new Option('Detail views', ''))
for (const [key, label] of Object.entries({
  close: 'Golghar close-up',
  facade: 'Shopfronts',
  road: 'Ashok Rajpath',
  aerial: 'District overhead',
  memorial: 'Memorial',
})) {
  extra.add(new Option(label, key))
}
extra.onchange = () => {
  inspect(extra.value)
  extra.selectedIndex = 0
  extra.blur()
}
document.querySelector('header').append(extra)
onkeydown = (e) => {
  keys[e.code] = true
  if (+e.key >= 1 && +e.key <= 6) reset(+e.key - 1)
  if (e.code === 'KeyR') reset(index)
}
onkeyup = (e) => (keys[e.code] = false)
onblur = () => (keys = {})
reset(0)
function frame(now) {
  let dt = Math.min(0.07, (now - last) / 1000)
  last = now
  let push =
    +(keys.KeyW || keys.ArrowUp || false) -
    +(keys.KeyS || keys.ArrowDown || false)
  let steer =
    +(keys.KeyA || keys.ArrowLeft || false) -
    +(keys.KeyD || keys.ArrowRight || false)
  if (cameraStudy && (push || steer)) reset(index)
  if (index !== 5) {
    if (push || steer) look = false
    v = T.MathUtils.clamp(
      (v + push * dt * 10) *
        Math.exp(-dt * (keys.Space ? 9 : push ? 0.25 : 1.5)),
      -9,
      25,
    )
    yaw += steer * Math.sign(v) * Math.min(1.6, Math.abs(v) * 0.29) * dt
    let X = x + sin(yaw) * v * dt,
      Z = z + cos(yaw) * v * dt
    if (!contact(X,Z)) {
      x = X
      z = Z
    } else v = 0
    const surface=ground(x,z)
    car.position.set(x, surface+.02, z)
    car.rotation.y = yaw + PI
    travel += v * dt
    model.drive(travel, steer * 0.28, !!keys.Space)
    let a = look ? atan2(views[index][3] - x, views[index][4] - z) : yaw
    cam.position.set(
      x - 8 * sin(a),
      look && index === 3 ? 12 : surface+3.3,
      z - 8 * cos(a),
    )
    cam.lookAt(
      x + 15 * sin(a),
      look && index === 3 ? 8 : look && index === 2 ? 6 : look ? 3.5 : surface+1,
      z + 15 * cos(a),
    )
  } else {
    cam.position.set(975, 805, 1390)
    cam.lookAt(980, 0, 930)
  }

  if (cameraStudy) {
    cam.position.set(...cameraStudy[0])
    cam.lookAt(...cameraStudy[1])
    car.visible = false
  }
  update(
    now * 0.001,
    x,
    z,
    index === 5 || cameraStudy === studies.aerial,
    cameraStudy ? cameraStudy[0][0] : x,
    cameraStudy ? cameraStudy[0][2] : z,
  )
  document.querySelector('#speed').textContent =
    Math.round(Math.abs(v) * 3.6) + ' km/h'
  r.render(scene, cam)
  requestAnimationFrame(frame)
}
document.querySelector('#loading').remove()
window.district = {
  inspect,
  reset,
  seg,
  clearance,
  status: () => ({
    x,
    z,
    v,
    tier: tiers[q],
    lots: lots.length,
    calls: r.info.render.calls,
  }),
}
requestAnimationFrame(frame)
