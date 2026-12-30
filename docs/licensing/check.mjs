// Run from any directory with Node.js. Only --builds requires local build products.
import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
const root = new URL('../../', import.meta.url)
const read = p => readFileSync(new URL(p, root), 'utf8').replace(/\r\n/g, '\n')
const csv = p => read('docs/licensing/' + p + '.csv').trimEnd().split('\n').slice(1)
  .map(line => line.slice(1, -1).split('","').map(field => field.replaceAll('""', '"')))
const baseline = new Map(csv('upstream').map(([path, sha]) => [path, sha]))
function blob(text) {
  return createHash('sha1').update('blob ' + Buffer.byteLength(text) + '\0').update(text).digest('hex')
}
for (const name of ['LICENSE', 'game/LICENSE', 'THREE-LICENSE.txt', 'game/lan/QR-LICENSE.txt']) {
  assert.equal(blob(read(name)), baseline.get(name), name + ' differs from the upstream notice')
}
const pkgs = JSON.parse(read('game/package-lock.json')).packages
const deps = csv('dependencies')
assert.equal(deps.length, Object.keys(pkgs).length - 1)
for (const [name, version, , , , license, , , resolved] of deps) {
  const entry = pkgs['node_modules/' + name]
  assert.deepEqual([version, license, resolved], [entry.version, entry.license, entry.resolved], name)
}
const vite = read('docs/licensing/VITE-LICENSE.md').split(/^# Licenses of bundled dependencies/m)[0]
  .replace(/^[\s\S]*?^MIT License$/m, 'MIT License').trim()
assert.ok(vite.includes('Vite contributors') && vite.endsWith('SOFTWARE.'))
function verifyPage(path) {
  const template = read(path).match(/<template id="software-notices">([\s\S]*?)<\/template>/)?.[1]
  assert.ok(template, 'Missing notices in ' + path)
  const text = template.replaceAll('&lt;', '<').replaceAll('&amp;', '&')
  for (const notice of [read('LICENSE'), read('THREE-LICENSE.txt'), vite]) {
    assert.ok(text.includes(notice.trim()), 'Incomplete notice in ' + path + ' for ' + notice.split('\n')[2])
  }
  console.log('Verified embedded notices in ' + path)
}
verifyPage('index.html')
if (process.argv.includes('--builds')) {
  for (const path of ['game/dist/index.html', 'game/NeuralNitro.html', 'game/NeuralNitro-LAN/game/index.html']) {
    verifyPage(path)
  }
  for (const file of ['game/LICENSE', 'game/lan/QR-LICENSE.txt', 'THREE-LICENSE.txt', 'docs/licensing/ESBUILD-LICENSE.md']) {
    assert.equal(read('game/NeuralNitro-LAN/' + file.split('/').pop()).trim(), read(file).trim(), file)
  }
}
console.log('Upstream notices and locked dependency versions checked')
