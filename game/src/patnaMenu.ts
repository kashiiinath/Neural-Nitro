import * as T from 'three'
import { streetCar, vehicle, selectedPaint } from './garage'
import { buildFor, drivers, carDriver } from './motorpool'
import { locations, PatnaRoads, river, type Options } from './patnaMap'
import './patnaMenu.css'

function portrait(el: HTMLCanvasElement, id: number) {
  const car = streetCar(id),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 2.45, 0.1, 60)
  const r = new T.WebGLRenderer({ alpha: true, antialias: true })
  try {
    r.setSize(686, 280)
    const key = new T.DirectionalLight(0xfff1d8, 3),
      rim = new T.DirectionalLight(0xc3ebff, 2.4)
    key.position.set(4, 7, -4)
    rim.position.set(-3, 3, 3)
    car.root.position.set(0, 0, 0)
    car.root.rotation.set(0, 0, 0)
    car.root.visible = true
    car.drive(0, 0, false)
    scene.add(
      new T.HemisphereLight(0xfffaff, 0xbdb4af, 1.85),
      key,
      rim,
      car.root,
    )
    cam.position.set(5.2, 2.1, -4.45)
    cam.lookAt(0, 0.67, 0)
    r.render(scene, cam)
    el.getContext('2d')!.drawImage(r.domElement, 0, 0)
  } finally {
    car.dispose()
    r.dispose()
    r.forceContextLoss()
  }
}

function drawOverview(el: HTMLCanvasElement, selected: number) {
  const m = new PatnaRoads(),
    ctx = el.getContext('2d')!
  const X = (x: number) => 250 + (x - m.center.x) * 0.022,
    Y = (y: number) => 182 + (y - m.center.z) * 0.022
  ctx.clearRect(0, 0, 500, 365)
  river(ctx, X, Y, 0.25)
  ctx.beginPath()
  for (const a of m.nodes)
    for (const i of a.links) {
      if (i < a.id) continue
      const b = m.nodes[i]
      ctx.moveTo(X(a.x), Y(a.z))
      ctx.lineTo(X(b.x), Y(b.z))
    }
  ctx.strokeStyle = '#b7cccfaa'
  ctx.lineWidth = 2.3
  ctx.stroke()
  locations.forEach(({ x, z }, i) => {
    const active = i === selected
    ctx.beginPath()
    ctx.arc(X(x), Y(z), active ? 12 : 6, 0, Math.PI * 2)
    ctx.fillStyle = active ? '#ffb224' : '#fff'
    ctx.fill()
    if (active) {
      ctx.strokeStyle = '#ffb22477'
      ctx.lineWidth = 13
      ctx.stroke()
    }
  })
}
const icon = (d: string) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  d +
  '"/></svg>'
const pin = icon(
  'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
)
const previews = locations.map(
  (p) => new URL(`../central/previews/${p.photo}.jpg`, import.meta.url).href,
)
export class PatnaMenu {
  readonly options: Options = {
    location: 0,
    night: false,
    weather: 'Clear',
    manual: false,
  }
  private el = document.createElement('section')
  open = false
  busy = false
  legacy = false
  private get(selector: string) {
    return this.el.querySelector<HTMLElement>(selector)!
  }
  show(
    id: number,
    manual: boolean,
    back: () => void,
    garage: () => void,
    launch: () => void,
  ) {
    const root = this.el,
      o = this.options
    this.open = true
    this.busy = false
    this.legacy = false
    o.manual = manual
    root.id = 'patna-launch'
    root.setAttribute('aria-label', 'Open World — Patna')
    const config = (group: string, labels: string[]) =>
      `<div class="pn-controls"><small>${group}</small><div>${labels.map((l) => '<button data-option="' + l + '">' + l + '</button>').join('')}</div></div>`
    root.innerHTML = `<div class="pn-view"></div><div class="pn-content">
 <div class="pn-top"><button class="pn-back">${icon('M21 12H3m8 8-8-8 8-8')} Main menu</button><span class="pn-rule"></span><button class="pn-legacy">Legacy map · Northbank ↗</button></div>
 <div class="pn-hero">
 <div class="pn-heading">
 <small><i></i> NEURAL NITRO &nbsp; / &nbsp; Free roam</small>
 <h1>OPEN WORLD<br><em>— PATNA</em></h1>
 <p>EXPLORE THE CITY. OWN THE STREETS.</p>
 </div>
 <aside><small>Patna <b>↑ N</b></small><canvas width="500" height="365"></canvas>
 <strong>${pin}<span></span></strong><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></aside>
 </div>
 <div class="pn-deck">
 <button class="pn-ride"><canvas width="686" height="280"></canvas><span><small class="pn-driver"></small><strong>${vehicle(id).name}</strong><b>Garage ↗</b></span></button>
 ${config('Time of day', ['Day', 'Night'])}${config('Weather', ['Clear', 'Rain', 'Fog'])}${config('Transmission', ['AT', 'MT'])}
 </div>
 <div class="pn-label"><small>Starting location &middot; Scroll to explore</small><span class="pn-rule"></span><small class="pn-count"></small></div>
 <div class="pn-sites">${locations.map((p, i) => `<button data-site="${i}" style="background-image:linear-gradient(0deg,#05090eee,transparent 87%),url('${previews[i]}')"><span>${String(i + 1).padStart(2, '0')}</span><strong>${p.name}</strong></button>`).join('')}</div>
 <div class="pn-footer"><div>${pin}<span></span></div><button class="pn-go">Enter city ${icon('m6 4 8 8-8 8m8-16 8 8-8 8')}</button></div>
 <div class="pn-loading" role="status" hidden></div></div>`
    document.body.append(root)
    const assigned = id >= 0 ? buildFor(id).driver : undefined
    const driver =
      id < 0
        ? undefined
        : drivers[
            assigned === undefined
              ? carDriver(id)
              : Object.keys(drivers)[assigned - 1]
          ]
    let name = driver?.name || 'Player'
    try {
      name = localStorage.getItem('rollingstart.initials') || name
    } catch {}
    this.get('.pn-driver').textContent =
      name + '  /  #' + (driver?.number || selectedPaint().number)
    portrait(root.querySelector('.pn-ride canvas')!, id)
    const update = () => {
      const i = o.location
      root.dataset.time = o.night ? 'night' : 'day'
      root.dataset.weather = o.weather
      this.get('.pn-view').style.backgroundImage = 'url("' + previews[i] + '")'
      this.get('aside strong span').textContent = locations[i].name
      this.get('.pn-footer span').textContent =
        locations[i].name +
        '   /   ' +
        (o.night ? 'Night' : 'Day') +
        '   /   ' +
        o.weather
      this.get('.pn-count').textContent =
        String(i + 1).padStart(2, '0') + '   /   ' + locations.length
      drawOverview(root.querySelector('aside canvas')!, i)
      root
        .querySelectorAll<HTMLElement>('[data-site],[data-option]')
        .forEach((b) => {
          const { site, option } = b.dataset
          b.setAttribute(
            'aria-pressed',
            String(
              site !== undefined
                ? +site === i
                : [
                    o.night ? 'Night' : 'Day',
                    o.weather,
                    o.manual ? 'MT' : 'AT',
                  ].includes(option!),
            ),
          )
        })
    }
    this.get('.pn-back').onclick = () => {
      this.close()
      back()
    }
    this.get('.pn-ride').onclick = () => {
      this.close()
      garage()
    }
    this.get('.pn-go').onclick = () => {
      if (!this.busy) launch()
    }
    this.get('.pn-legacy').onclick = () => {
      this.legacy = true
      this.close()
      launch()
    }
    root.querySelectorAll<HTMLElement>('[data-site]').forEach(
      (b, i) =>
        (b.onclick = () => {
          o.location = i
          update()
        }),
    )
    root.querySelectorAll<HTMLElement>('[data-option]').forEach(
      (b) =>
        (b.onclick = () => {
          const v = b.dataset.option!
          if (v === 'Day' || v === 'Night') o.night = v === 'Night'
          else if (v === 'AT' || v === 'MT') o.manual = v === 'MT'
          else if (v === 'Clear' || v === 'Fog' || v === 'Rain') o.weather = v
          update()
        }),
    )
    update()
    this.get('.pn-go').focus({ preventScroll: true })
  }
  input(x: number, y: number, ok: boolean, back: boolean) {
    if (this.busy) return
    if (back) return this.get('.pn-back').click()
    const buttons = Array.from(this.el.querySelectorAll('button'))
    const focused = buttons.indexOf(document.activeElement as HTMLButtonElement)
    if (ok) return (buttons[focused] ?? this.get('.pn-go')).click()
    if (x || y)
      buttons[(focused + (x || y) + buttons.length) % buttons.length].focus()
  }
  loading(failed = false) {
    this.busy = !failed
    this.el.querySelectorAll('button').forEach((b) => (b.disabled = this.busy))
    const el = this.get('.pn-loading')
    el.hidden = failed
    el.textContent =
      'Loading Patna  /  ' + locations[this.options.location].name
    if (failed)
      this.get('.pn-footer span').textContent =
        'District unavailable. Retry or select Legacy map.'
  }
  close() {
    this.el.remove()
    this.busy = this.open = false
  }
}
