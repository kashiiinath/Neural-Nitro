// Serve the local Pages files through Playwright. No network or source hooks.
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { resolve, sep } from 'node:path'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const require = createRequire(import.meta.url)
const { chromium } = require(
  require.resolve('playwright-core', { paths: ['.', '../../.tools'] }),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = [],
    models = []
  const offline = process.argv.includes('--offline')
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error' || e.text().includes('unavailable'))
      errors.push(e.text().slice(0, 180))
  })
  if (!offline)
    await p.route('**/*', async (r) => {
      const url = new URL(r.request().url())
      if (url.hostname !== 'localhost') return r.abort()
      const path = resolve(
        '..',
        '.' + (url.pathname === '/' ? '/index.html' : url.pathname),
      )
      if (!path.startsWith(resolve('..') + sep) || !existsSync(path)) {
        errors.push(path)
        return r.fulfill({ status: 404 })
      }
      if (path.endsWith('.glb')) models.push(url.pathname)
      await r.fulfill({ path })
    })
  await p.goto(
    offline
      ? pathToFileURL(resolve('NeuralNitro.html')).href + '?quality=medium'
      : 'http://localhost/?quality=medium',
    { timeout: 100000 },
  )
  await p.waitForTimeout(1000)
  console.log(errors, await p.title())
  await p.waitForSelector('#front .choices button:visible', { timeout: 30000 })
  console.log(await p.locator('#front button:visible').allTextContents())
  await p.locator('#front .choices button').first().click()
  await p.locator('[aria-label="Open World"]').first().click({ timeout: 15000 })
  await p.waitForSelector('#patna-launch')
  assert.equal(await p.locator('[data-site]').count(), 20)
  await p.click('[data-site="5"]')
  await p.click('[data-option="Rain"]')
  await p.waitForTimeout(500)
  if (!offline)
    await p.screenshot({ path: '../docs/patna/menu.jpg', quality: 88 })
  await p.click('.pn-go')
  await p.waitForSelector('#road-session[data-ready="true"]', {
    timeout: 90000,
  })
  await p.keyboard.down('ArrowUp')
  await p.waitForTimeout(1800)
  await p.keyboard.up('ArrowUp')
  await p.screenshot({
    path: '../docs/patna/' + (offline ? 'offline' : 'package') + '.jpg',
    quality: 90,
  })
  const speed = await p.locator('.road-speed strong').innerText()
  console.log({ speed, models, errors })
  assert.ok(parseFloat(speed) > 0)
  if (!offline)
    assert.ok(
      ['river', 'setu', 'districts'].every((name) =>
        models.some((p) => p.includes('/' + name + '-')),
      ),
    )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
