import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium } = require(
  require.resolve('playwright-core', { paths: ['.', '../../.tools'] }),
)
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: [] })
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } })
  const errors = []
  const shot = async (name) => {
    if (process.env.SNAP)
      await p.screenshot({
        path: process.env.SNAP + name + '.jpg',
        quality: 92,
      })
  }
  p.on('pageerror', (e) => {
    console.log('ERROR', e.stack?.slice(0, 550))
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('unavailable')) {
      console.log(m.text().slice(0, 300))
      errors.push(m.text().slice(0, 200))
    }
  })
  p.on('response', (r) => {
    if (r.status() >= 400) {
      errors.push(r.url())
      console.log(r.status(), r.url())
    }
  })
  try {
    await p.route('**/@vite/client', (r) =>
      r.fulfill({
        contentType: 'application/javascript',
        body: 'export function updateStyle(id,text){let s=document.createElement("style");s.textContent=text;document.head.append(s)} export function removeStyle(){} export function createHotContext(){return {accept(){},prune(){}}}',
      }),
    )
    await p.route('**/src/main.ts*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          'new NeuralNitroGame()',
          'window.game=new NeuralNitroGame()',
        ),
      })
    })
    await p.goto('http://127.0.0.1:5173/')
    await p.waitForFunction(() => window.game !== undefined, null, {
      timeout: 90000,
    })
    await p.waitForTimeout(1200)
    const menu = async () => {
      await p.evaluate(() => {
        game.front.mode = 10
        game.front.show('mode')
      })
      await p.keyboard.press('Enter')
      await p.waitForSelector('#patna-launch', { timeout: 10000 })
      await p.waitForTimeout(650)
    }
    await menu()
    await p.click('[data-site="4"]')
    await shot('start')
    console.log('menu ready')

    const site = 'rajpath'
    let t = Date.now()
    await p.click('.pn-go')
    await p.waitForSelector('#road-session[data-ready="true"]', {
      timeout: 70000,
    })
    await p.waitForTimeout(450)
    const load = Date.now() - t
    await p.waitForTimeout(1250)
    const state = () =>
      p.evaluate(() => {
        const s = game.streets
        return {
          x: s.pos.x,
          z: s.pos.z,
          speed: game.player.speed,
          angle: s.heading,
          road: s.map.road(s.pos),
          vehicle: s.hud.dataset.vehicle,
          tier: s.hud.dataset.tier,
          fog: s.scene.fog.density,
          sky: s.scene.backgroundIntensity,
          wet: s.world.district.env.road.roughness,
          view: s.view,
        }
      })
    const start = await state()
    console.log(site, load, start)
    await shot(site)
    await p.keyboard.down('ArrowUp')
    let perf = await p.evaluate(
      (ms) =>
        new Promise((resolve) => {
          let frames = 0,
            t = performance.now(),
            last = t,
            intervals = []
          function loop(now) {
            frames++
            intervals.push(now - last)
            last = now
            if (now - t < ms) requestAnimationFrame(loop)
            else
              resolve({
                fps: +((frames * 1000) / (now - t)).toFixed(1),
                frames,
                ms: Math.floor(now - t),
                p95: Math.round(
                  intervals.sort((a, b) => a - b)[Math.floor(frames * 0.95)],
                ),
              })
          }
          requestAnimationFrame(loop)
        }),
      2800,
    )
    await p.keyboard.up('ArrowUp')
    const end = await state(),
      metres = +Math.hypot(start.x - end.x, start.z - end.z).toFixed(1)
    console.log(site, perf, metres, end.speed)

    await shot('drive')
    const graph = await p.evaluate(() => {
      let hits = [],
        m = game.streets.map,
        seen = new Set([0]),
        blocked = 0,
        count = 0
      for (let i of seen) {
        let a = m.nodes[i]
        for (let k of a.links) {
          seen.add(k)
          if (k < i) continue
          let b = m.nodes[k],
            n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z))
          for (let j = 0; j <= n; j++) {
            count++
            if (
              m.blocked({
                x: a.x + ((b.x - a.x) * j) / n,
                z: a.z + ((b.z - a.z) * j) / n,
              })
            ) {
              blocked++
              let x = a.x + ((b.x - a.x) * j) / n,
                z = a.z + ((b.z - a.z) * j) / n,
                h = game.streets.world.district.contact(x, z)
              if (!hits.some((k) => k.shape?.x === h.shape?.x))
                hits.push({ x, z, ...h })
            }
          }
        }
      }
      let gl = game.renderer.getContext()
      return {
        hits,
        points: m.nodes.length,
        connected: seen.size,
        blocked,
        count,
        gpu: gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
        ),
        size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      }
    })
    console.log(JSON.stringify(graph).slice(0, 1300))
    const results = await p.evaluate(() => {
      const s = game.streets,
        m = s.map,
        car = game.player,
        dt = 1 / 120
      const tick = (gas, brake, steerAxis = 0) =>
        s.tick(dt, {
          throttle: gas,
          brake,
          steerAxis,
          left: false,
          right: false,
          shiftUpPressed: false,
          shiftDownPressed: false,
        })
      function reset() {
        s.restart()
        s.traffic.units = []
      }
      reset()
      for (let i = 0; i < 200; i++) tick(true, false)
      const initial = car.speed
      for (let i = 0; i < 520; i++) tick(false, true)
      const reverse = [car.speed, car.reversing, s.pos.x]
      function follow(points) {
        let i = 0,
          stall = 0,
          maxY = 0,
          maxOff = -99
        for (let f = 0; f < 40000; f++) {
          const { x, z } = s.pos
          while (
            i < points.length &&
            Math.hypot(points[i].x - x, points[i].z - z) < 5
          )
            i++
          if (i === points.length) break
          const t = points[i],
            a = Math.atan2(t.x - x, z - t.z) - s.heading
          const steer = Math.atan2(Math.sin(a), Math.cos(a)) * 2.4
          tick(car.speed < 6, false, steer)
          maxY = Math.max(maxY, m.ground(s.pos))
          maxOff = Math.max(maxOff, m.road(s.pos))
          stall = car.speed < 0.3 ? stall + 1 : 0
          if (stall > 150) break
        }
        return {
          i,
          n: points.length,
          target: points[i],
          pos: { ...s.pos },
          maxY,
          maxOff,
          heading: s.heading,
        }
      }
      reset()
      s.heading = -1.73
      const residential = follow([
        { x: 385, z: 793.6 },
        { x: 343, z: 792 },
        { x: 334, z: 792 },
        { x: 330, z: 799 },
        { x: 322, z: 854 },
      ])
      for (let i = 0; i < 690; i++) tick(false, true, 0)
      const returnRoad = follow([
        { x: 329, z: 794 },
        { x: 336, z: 791 },
        { x: 351, z: 791 },
        { x: 430, z: 801 },
      ])
      reset()
      const route = m
        .route(m.nearest(s.pos), m.places[3].id)
        .map((id) => m.nodes[id])
      const drive = follow(route)
      reset()
      const side = follow([
        { x: 551, z: 820 },
        { x: 557, z: 817 },
        { x: 563, z: 796 },
        { x: 575, z: 742 },
        { x: 581, z: 738 },
        { x: 590, z: 743 },
        { x: 571, z: 797 },
        { x: 574, z: 812 },
        { x: 594, z: 827 },
        { x: 647, z: 835 },
      ])
      reset()
      Object.assign(s.pos, { x: 1013, z: 954 })
      s.heading = Math.PI
      const field = follow([
        { x: 1013, z: 965 },
        { x: 1015, z: 1020 },
        { x: 1017, z: 1100 },
      ])
      return {
        initial,
        reverse,
        residential,
        returnRoad,
        drive,
        side,
        field,
        granary: m.blocked({ x: 449, z: 854 }),
        water: !!s.scene.getObjectByName('Ganga'),
      }
    })
    console.log(JSON.stringify(results))
    await p.evaluate(() => game.streets.exit())
    for (const night of [false, true]) {
      await menu()
      await p.click('[data-site="3"]')
      if (night) await p.click('[data-option="Night"]')
      await p.click('.pn-go')
      await p.waitForSelector('#road-session[data-ready="true"]', {
        timeout: 75000,
      })
      await p.waitForTimeout(1000)
      await shot(night ? 'bridge-night' : 'bridge')
      const read = () =>
        p.evaluate(() => {
          const s = game.streets,
            w = s.scene.getObjectByName('Ganga')
          return [
            w.visible,
            w.material.uniforms.time.value,
            w.material.uniforms.daylight.value,
            s.visual.root.position.y,
          ]
        })
      const before = await read()
      await p.keyboard.press('F6')
      await p.evaluate(() => {
        let s = game.streets
        s.camera.position.set(s.pos.x - 50, 23, s.pos.z + 40)
        s.camera.lookAt(s.pos.x + 65, -2, s.pos.z - 40)
      })
      await p.waitForTimeout(800)
      await shot(night ? 'water-night' : 'water')
      const after = await read()
      console.log('water', before, after)
      assert.ok(before[0] && after[1] > before[1] && before[3] > 6)
      assert.equal(before[2] < 0.1, night)
      await p.evaluate(() => game.streets.exit())
    }
    assert.equal(graph.blocked, 0)
    assert.equal(graph.connected, graph.points)
    assert.ok(
      results.granary &&
        results.water &&
        results.initial > 0 &&
        results.reverse[1],
    )
    for (const route of [
      results.drive,
      results.field,
      results.side,
      results.residential,
      results.returnRoad,
    ])
      assert.equal(route.i, route.n)
    assert.ok(results.drive.maxY > 6 && results.side.maxOff > 1)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})()
