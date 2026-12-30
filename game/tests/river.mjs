import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium } = require(
  require.resolve('playwright-core', { paths: ['.', '../../.tools'] }),
)
const root = '../docs/patna/'
mkdirSync(root, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('unavailable')) {
      console.error(m.text().slice(-500))
      errors.push(m.text())
    }
  })
  await p.route('**/@vite/client', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: 'export function updateStyle(id,css){let el=document.createElement("style");el.textContent=css;document.head.append(el)}export function removeStyle(){}export function createHotContext(){return {accept(){},prune(){}}}',
    }),
  )
  await p.route('**/src/main.ts*', async (r) => {
    const response = await r.fetch()
    await r.fulfill({
      response,
      body: (await response.text()).replace(
        'new NeuralNitroGame()',
        'window.game=new NeuralNitroGame()',
      ),
    })
  })
  await p.goto('http://127.0.0.1:5173/')
  await p.waitForFunction(() => window.game, null, { timeout: 120000 })
  await p.waitForTimeout(1500)
  await p.evaluate(() => {
    game.front.mode = 10
    game.front.show('mode')
  })
  await p.keyboard.press('Enter')
  await p.waitForSelector('#patna-launch')
  console.log('launch')
  await p.click('.pn-go')
  await p.waitForSelector('#road-session[data-ready="true"]', {
    timeout: 90000,
  })
  console.log('launched')
  const result = await p.evaluate(async () => {
    const s = game.streets,
      m = s.map,
      w = s.world.district
    const hits = [],
      grades = [],
      spawns = []
    const { corridors } = await import('/central/patna/routes.js')
    const { locations } = await import('/src/patnaMap.ts')
    for (const loc of locations) if (m.blocked(loc)) spawns.push(loc.name)
    for (const n of m.nodes)
      for (const id of n.links) {
        if (n.id > id) continue
        const b = m.point(id),
          len = Math.ceil(Math.hypot(b.x - n.x, b.z - n.z))
        const route = corridors.find((c) =>
          c.points.some(
            ([x, z, y = 0], i) =>
              x === n.x &&
              z === n.z &&
              y === n.y &&
              [c.points[i - 1], c.points[i + 1]].some(
                (pt) =>
                  pt && pt[0] === b.x && pt[1] === b.z && (pt[2] ?? 0) === b.y,
              ),
          ),
        )?.name
        for (let i = 0; i <= len; i++) {
          const u = i / len,
            x = n.x + u * (b.x - n.x),
            z = n.z + u * (b.z - n.z),
            y = n.y + u * (b.y - n.y)
          const hit = w.contact(x, z) || w.contact(x, z, 0.94, y)
          if (
            hit &&
            !hits.some((h) => h.name === route && h.shape === !!hit.shape)
          ) {
            hits.push({ name: route, x, z, y, shape: !!hit.shape, hit })
          }
          const h = w.ground(x, z, y)
          if (
            route &&
            Math.abs(h - y) > 0.45 &&
            !grades.some((g) => g.route === route)
          )
            grades.push({ route, x, z, y, h })
        }
      }
    return { hits, grades, spawns }
  })
  console.log(JSON.stringify(result))
  const snap = async (name) => {
    await p.waitForTimeout(500)
    await p.screenshot({ path: root + name + '.jpg', quality: 91 })
  }
  const spawn = async (i) =>
    p.evaluate((i) => {
      const s = game.streets
      s.options.location = i
      s.restart()
    }, i)
  const camera = async (eye, target) =>
    p.evaluate(
      ([e, v]) => {
        const s = game.streets
        s.switchCamera('free')
        s.camera.position.set(...e)
        s.camera.lookAt(...v)
      },
      [eye, target],
    )
  if (process.env.SHOTS) {
    const shots = [
      'setu',
      'pahleja',
      'marine',
      'digha',
      'beach',
      'ghat',
      'junction',
      'zoo',
      'park',
      'atal',
      'aiims',
      'pmch',
      'flyover',
      'lower',
      'metro',
    ]
    for (let i = 0; i < shots.length; i++) {
      await spawn(i + 5)
      if (i === 4) {
        await p.evaluate(() => {
          const s = game.streets
          s.traffic.units = []
          for (let j = 0; j < 620; j++)
            s.tick(1 / 120, {
              throttle: s.player.speed < 10,
              brake: false,
              steerAxis: 0,
            })
        })
      }
      await snap(shots[i])
      if (process.env.PREVIEWS && i !== 1 && i !== 3 && i !== 13) {
        await p.evaluate(() => (game.streets.hud.style.visibility = 'hidden'))
        await p.screenshot({
          path: 'central/previews/' + shots[i] + '.jpg',
          quality: 81,
        })
        await p.evaluate(() => (game.streets.hud.style.visibility = ''))
      }
    }
    await spawn(5)
    await p.evaluate(() => (game.streets.clock = 4))
    await camera([-3808, 16, -3020], [-3782, 11, -2925])
    await snap('rail')
    await spawn(10)
    await p.evaluate(() => (game.streets.clock = 0))
    await camera([3764, 8, 695], [3739, 0, 661])
    await snap('docking')
    await camera([3710, 22, 625], [3745, 1, 700])
    await snap('plaza')
    await spawn(0)
    await snap('central')
    await p.evaluate(() => game.streets.toggleMap())
    await snap('map')
  }
  await spawn(10)
  await p.keyboard.press('KeyB')
  const boating = await p.evaluate(() => {
    const s = game.streets,
      b = s.world.district.skiff
    const start = b.z
    for (let j = 0; j < 445; j++)
      s.tick(1 / 120, { throttle: true, brake: false, steerAxis: 0 })
    return { aboard: s.boating, distance: start - b.z }
  })
  console.log('boat', boating)
  assert.ok(boating.aboard && boating.distance > 18)
  if (process.env.SHOTS) await snap('boat')
  const landing = await p.evaluate(() => {
    const s = game.streets,
      b = s.world.district.skiff
    for (let j = 0; j < 1500 && b.z < s.mooring.z - 3; j++)
      s.tick(1 / 120, { throttle: false, brake: true, steerAxis: 0 })
    for (let j = 0; j < 250; j++)
      s.tick(1 / 120, { throttle: false, brake: false, steerAxis: 0 })
    return s.canLand
  })
  assert.ok(landing)
  await p.keyboard.press('KeyB')
  assert.equal(await p.evaluate(() => game.streets.boating), false)
  const drives = await p.evaluate(async () => {
    const s = game.streets,
      m = s.map
    const { corridors } = await import('/central/patna/routes.js')
    const { bank } = await import('/central/patna/banks.js')
    const results = []
    function drive(name, points, speed = 12) {
      s.restart()
      s.traffic.units = []
      const [x, z, y = 0] = points[0]
      Object.assign(s.pos, { x, z, y })
      s.heading = s.steerCam = Math.atan2(points[1][0] - x, z - points[1][1])
      let i = 1,
        dist = 0,
        max = 0,
        min = 100,
        maxStep = 0,
        lastY = y,
        stall = 0
      for (let f = 0; f < 150000 && i < points.length; f++) {
        const [X, Z] = points[i],
          dx = X - s.pos.x,
          dz = Z - s.pos.z
        const gap = Math.hypot(dx, dz)
        if (gap < 4) {
          i++
          continue
        }
        let a = Math.atan2(dx, -dz) - s.heading
        a = Math.atan2(Math.sin(a), Math.cos(a))
        const target = gap < 28 && i + 1 < points.length ? 7 : speed
        s.tick(1 / 120, {
          throttle: s.player.speed < target,
          brake: s.player.speed > target + 1,
          steerAxis: Math.max(-1, Math.min(1, a * 2.4)),
          left: false,
          right: false,
          shiftUpPressed: false,
          shiftDownPressed: false,
        })
        max = Math.max(max, s.pos.y)
        min = Math.min(min, s.pos.y)
        maxStep = Math.max(maxStep, Math.abs(s.pos.y - lastY))
        lastY = s.pos.y
        dist += s.player.speed / 120
        stall = s.player.speed < 0.4 ? stall + 1 : 0
        if (stall > 180) break
      }
      const round = (n) => Math.round(n * 100) / 100
      results.push({
        name,
        passed: i === points.length,
        km: round(dist / 1000),
        min: round(min),
        max: round(max),
        step: round(maxStep),
        ...(i !== points.length
          ? { target: points[i], pos: { ...s.pos } }
          : {}),
      })
    }
    for (const c of corridors) {
      if (c.kind === 'merge') continue
      const line = c.name.startsWith('Lower')
        ? [...c.points].reverse()
        : c.points
      drive(c.name, line, c.kind === 'setu' ? 34 : 12)
    }
    drive(
      'Drive on sand',
      [
        [2540, 713],
        [2540, 656],
        [2550, 647],
        [2620, 649],
      ],
      7,
    )
    drive(
      'Deep water stop',
      [
        [2540, 680],
        [2540, 580],
      ],
      7,
    )
    results.at(-1).passed =
      s.pos.z > bank(s.pos.x) &&
      s.pos.z < bank(s.pos.x) + 12 &&
      s.player.speed < 1
    return results
  })
  console.log(JSON.stringify(drives))
  writeFileSync(root + 'drives.json', JSON.stringify(drives, null, 2))
  const motion = await p.evaluate(async () => {
    const s = game.streets,
      scene = s.scene,
      w = s.world.district
    const { setu } = await import('/central/patna/routes.js')
    const sample = (t) => {
      const [x, z] = setu(250)
      w.update(t, x, z, false, x, z)
      const cab = scene.getObjectByName('Cab').position
      const train = [cab.x, cab.y, cab.z]
      w.update(t, 3738, 700, false, 3738, 700)
      const boat = scene.getObjectByName('Launch')
      return {
        t,
        train,
        boat: boat.position.toArray(),
        docked: boat.userData.docked,
        road: w.ground(x, z, 20),
        water: scene.getObjectByName('Ganga').material.uniforms.time.value,
      }
    }
    return [sample(1), sample(55), sample(182)]
  })
  console.log({ motion })
  const perf = []
  if (process.env.SHOTS) {
    for (const site of [5, 7, 10, 11, 14, 18]) {
      await spawn(site)
      await p.waitForTimeout(850)
      const reading = await p.evaluate(
        () =>
          new Promise((resolve) => {
            const frames = [],
              start = performance.now()
            let last = start
            const step = (t) => {
              frames.push(t - last)
              last = t
              if (t - start < 2450) requestAnimationFrame(step)
              else
                resolve({
                  fps: Math.round((10000 * frames.length) / (t - start)) / 10,
                  p95: Math.round(
                    frames.sort((a, b) => a - b)[
                      Math.floor(0.95 * frames.length)
                    ],
                  ),
                  calls: game.renderer.info.render.calls,
                })
            }
            requestAnimationFrame(step)
          }),
      )
      perf.push({ site, ...reading })
    }
    await spawn(10)
    await p.evaluate(() => (game.streets.clock = 550))
    await camera([3764, 8, 695], [3739, 0, 661])
    await snap('night')
    await spawn(5)
    await snap('night-road')
    await p.evaluate(() => {
      game.streets.clock = 604
      game.streets.switchCamera('free')
    })
    await camera([-3808, 16, -3020], [-3782, 11, -2925])
    await snap('night-rail')
    console.log(perf)
    writeFileSync(
      root + 'browser.json',
      JSON.stringify({ boating, landing, motion, perf, result }, null, 2),
    )
  }
  assert.equal(drives.filter((d) => !d.passed).length, 0)
  assert.equal(motion[0].docked, true)
  assert.equal(motion[1].docked, false)
  assert.equal(motion[2].docked, true)
  assert.ok(
    motion[1].boat[0] !== motion[0].boat[0] &&
      motion[1].train[0] !== motion[0].train[0],
  )
  assert.ok(motion.every((m) => m.road > m.train[1] + 6 && m.train[1] === 6.3))
  assert.deepEqual(result.hits, [])
  assert.deepEqual(result.grades, [])
  assert.deepEqual(result.spawns, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
