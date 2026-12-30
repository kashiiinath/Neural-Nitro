import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium } = require(
  require.resolve('playwright-core', { paths: ['.', '../../.tools'] }),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 640 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 300))
    }
  })
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replace('new NeuralNitroGame()', 'window.game=new NeuralNitroGame()')
      .replace(
        'requestAnimationFrame(this.loop);',
        'if(window.game)return;requestAnimationFrame(this.loop);',
      )
    await route.fulfill({ response, body })
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.game !== undefined, null, {
    timeout: 120000,
  })
  const checks = []
  for (const mode of [8, 9, 10]) {
    const result = await page.evaluate(async (mode) => {
      const g = game,
        p = g.player
      if (mode === 10) {
        g.front.mode = 10
        g.front.show('mode')
        g.front.input(0, 0, true, false)
        g.front.patna.options.location = 3
        g.front.showroom.choice = -1
        await g.launchPatna()
      } else {
        g.front.showroom.choice = 0
        g.front.game.race(mode, false)
      }
      const s = g.streets,
        fx = s ? s.tyreSmoke : g.particles
      const pool = fx.smoke
      const tick = () => (s ? s.tick(1 / 120, g.readInput()) : g.step(1 / 120))
      const draw = () =>
        s ? s.render(g.renderer, 0, false, 1 / 60) : g.renderFrame(1 / 60)
      g.keys.clear()
      for (let i = 0; g.phase === 'countdown' && i < 1400; i++) tick()
      g.keys.add('ArrowUp')
      for (let i = 0; p.speed < 52 && i < 550; i++) tick()
      const straight = pool.geometry.instanceCount,
        speed = p.speed
      g.keys.add('ArrowRight')
      g.keys.add('KeyX')
      for (let i = 0; i < 85; i++) {
        if (i === 14) g.keys.delete('KeyX')
        tick()
      }
      draw()
      const n = pool.geometry.instanceCount,
        birth = pool.geometry.attributes.birth
      let distances = []
      if (s && n >= 2) {
        const rear = s.visual.wheels.filter((w) => w.position.z > 0)
        distances = rear.map((w) => {
          const loc = w.position.clone()
          w.getWorldPosition(loc)
          return Math.min(
            ...[n - 1, n - 2].map((i) =>
              Math.hypot(loc.x - birth.getX(i), loc.z - birth.getZ(i)),
            ),
          )
        })
      }
      const scene = s ? (s.scene ?? s.city.scene) : g.scene
      const camera = s ? s.camera : g.camera
      const gl = g.renderer.getContext(),
        w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const pixels = (visible) => {
        pool.mesh.visible = visible
        g.renderer.render(scene, camera)
        const data = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
        return data
      }
      const visible = pool.mesh.visible
      const off = pixels(false),
        on = pixels(visible)
      let changed = 0,
        peak = 0
      for (let i = 0; i < off.length; i += 4) {
        const diff = Math.abs(on[i] - off[i])
        if (diff > 4) changed++
        peak = Math.max(peak, diff)
      }
      window.smokeTest = { tick, draw, pool, fx }
      return {
        mode,
        changed,
        peak,
        heat: fx.heat,
        speed,
        straight,
        n,
        drift: p.isDrifting,
        slip: p.rearSlip,
        state: s?.traffic.state,
        distances,
        height: birth.getY(n - 1),
        visible,
      }
    }, mode)
    console.log(result)
    if (process.env.SNAP)
      await page.screenshot({
        path: process.env.SNAP + 'smoke-' + mode + '.jpg',
        quality: 92,
      })
    const cleanup = await page.evaluate(() => {
      const g = game,
        s = g.streets,
        { tick, pool, draw } = window.smokeTest
      g.keys.clear()
      for (let i = 0; i < 420; i++) tick()
      const faded = !pool.mesh.visible
      let donut, corner
      if (s?.restart) {
        s.restart()
        g.keys.add('ArrowUp')
        g.keys.add('ArrowRight')
        for (let i = 0; i < 220; i++) tick()
        donut = pool.geometry.instanceCount
        s.restart()
        g.keys.delete('ArrowRight')
        for (let i = 0; g.player.speed < 55 && i < 550; i++) tick()
        g.keys.add('ArrowLeft')
        for (let i = 0; i < 78; i++) tick()
        corner = pool.geometry.instanceCount
        g.keys.clear()
        s.restart()
        if (pool.mesh.visible) throw Error('Smoke survived restart')
      }
      let freed = false
      pool.mesh.material.addEventListener('dispose', () => (freed = true))
      if (s) s.exit()
      else g.returnToTitle()
      delete window.smokeTest
      return { donut, corner, faded, clean: !s || (!pool.mesh.parent && freed) }
    })
    console.log(cleanup)
    checks.push({ ...result, ...cleanup })
  }
  for (const run of checks) {
    assert.equal(run.straight, 0)
    assert.ok(run.changed > 50)
    assert.ok(run.visible && run.n >= 2 && run.drift)
    if (run.mode === 9) assert.equal(run.state, 'Pursuit')
    if (run.mode === 10)
      assert.ok(run.donut > 0 && run.corner > 0 && run.height > 6)
    assert.ok(run.faded && run.clean)
    assert.ok(run.distances.every((d) => d < 2))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
