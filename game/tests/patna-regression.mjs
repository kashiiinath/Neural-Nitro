// Exercise the original renderers after the Open World extension.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium } = require(
  require.resolve('playwright-core', { paths: ['.', '../../.tools'] }),
)
const dir = '../docs/patna/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 100))
  })
  await page.route('**/@vite/client', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: 'export function updateStyle(id,css){let el=document.createElement("style");el.textContent=css;document.head.append(el)}export function removeStyle(){}export function createHotContext(){return {accept(){},prune(){}}}',
    }),
  )
  await page.route('**/src/main.ts*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text())
      .replace(
        'new NeuralNitroGame()',
        'window.game=new NeuralNitroGame();window.courses=[...patnaVariants,marine,...circuits]',
      )
      .replaceAll(
        'requestAnimationFrame(this.loop);',
        'if(window.game)return;requestAnimationFrame(this.loop);',
      )
    await route.fulfill({ response, body })
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.courses !== undefined, null, {
    timeout: 120000,
  })
  const runs = []
  const count = await page.evaluate(() => courses.length)
  assert.ok(count >= 7)
  for (let i = 0; i < count; i++) {
    const result = await page.evaluate((i) => {
      const g = game
      if (g.phase !== 'title') g.returnToTitle()
      g.front.mode = 0
      g.front.show('course')
      g.selectCircuit(courses[i])
      g.front.game.race(0, false)
      const input = g.readInput
      g.readInput = () => ({ throttle: true, brake: false, steerAxis: 0 })
      for (let j = 0; j < 1300 && g.player.totalDistance < 110; j++)
        g.step(1 / 120)
      g.readInput = input
      g.renderFrame(0.016)
      return {
        course: g.track.course.name,
        id: g.track.course.id,
        condition: g.track.course.condition,
        phase: g.phase,
        metres: Math.round(g.player.totalDistance),
        grid: g.aiPack.cars.length,
      }
    }, i)
    console.log(result)
    runs.push(result)
    assert.ok(result.metres > 80 && result.phase === 'racing')
    if (result.id === 'marine')
      await page.screenshot({ path: dir + 'arcade.jpg' })
  }
  const chase = await page.evaluate(() => {
    const g = game
    g.returnToTitle()
    g.front.mode = 9
    g.front.game.race(9, false)
    const s = g.streets
    const { x, z } = s.pos
    const input = {
      throttle: true,
      brake: false,
      steerAxis: 0,
      left: false,
      right: false,
    }
    for (let i = 0; i < 420; i++) s.tick(1 / 120, input)
    s.render(g.renderer, 0, false, 0.02)
    return {
      police: s.police,
      cars: s.vehicles.length,
      metres: Math.round(Math.hypot(s.pos.x - x, s.pos.z - z)),
      state: s.traffic.state,
    }
  })
  console.log(chase, errors)
  await page.screenshot({ path: dir + 'police.jpg' })
  assert.ok(chase.police && chase.cars === 6 && chase.metres > 40)
  assert.deepEqual(errors, [])
  writeFileSync(dir + 'modes.json', JSON.stringify({ runs, chase }, null, 2))
} finally {
  await browser.close()
}
