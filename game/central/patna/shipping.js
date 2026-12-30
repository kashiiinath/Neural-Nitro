import * as T from 'three'
import { bank, opposite } from './banks'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export async function shipping(scene, q) {
  const kit = (
    await new GLTFLoader().loadAsync(
      new URL('./river.glb', import.meta.url).href,
    )
  ).scene
  const spawn = (name) => {
    const obj = kit.getObjectByName(name).clone()
    obj.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    scene.add(obj)
    return obj
  }
  const dock = 3738,
    quay = bank(dock)
  spawn('Jetty').position.set(dock, -1.27, quay + 1)
  // Loop with a tangential slow approach along the pontoon.
  const ferry = new T.CatmullRomCurve3(
    [
      [dock + 5, quay - 11],
      [dock + 6, quay - 28],
      [3755, 597],
      [3860, 481],
      [3780, 331],
      [3560, 360],
      [3460, 492],
      [3610, 606],
      [3720, 640],
      [3757, 652],
      [3756, 668],
      [3746, 675],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
    true,
  )
  const ships = []
  const skiff = { x: dock - 6, z: quay - 11, yaw: 0, speed: 0 }
  function vessel(name, center, range, speed, phase, route = false) {
    const model = spawn(name)
    const width = { Cruise: 8, Launch: 3, Tour: 4, Barge: 6, Dinghy: 2 }[name]
    const wake = new T.Group()
    const geo = new T.PlaneGeometry(width * 0.63, width * 5)
    const foam = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 v;uniform float time;void main(){float f=sin(84.*v.y+sin(26.*v.x+time*3.)*3.+time*6.)+sin(137.*v.x+sin(92.*v.y+time*5.));gl_FragColor=vec4(.89,.9,.79,(.3+.125*f)*sin(3.14159*v.x)*v.y*smoothstep(0.,.22,1.-v.y));}',
    })
    for (const k of [-1, 1]) {
      const side = new T.Mesh(geo, foam)
      side.rotation.set(-Math.PI / 2, -k * 0.29, 0, 'YXZ')
      side.position.set(k * width * 0.87, 0, width * 4)
      wake.add(side)
    }
    scene.add(wake)
    ships.push((time, x, z) => {
      let X,
        Z,
        yaw,
        moving = true
      if (route === 'player') {
        X = skiff.x
        Z = skiff.z
        yaw = -skiff.yaw
        moving = Math.abs(skiff.speed) > 0.6
      } else if (route) {
        const clock = (time + 4) % 182
        moving = clock > 14
        const t = Math.max(0, (clock - 14) / 168)
        const u = t - Math.sin(t * Math.PI * 2) / 6.2831853
        const p = ferry.getPointAt(u),
          d = ferry.getTangentAt(u)
        X = p.x
        Z = p.z
        yaw = Math.atan2(-d.x, -d.z)
        model.userData.docked = !moving
      } else {
        const a = phase + (time * speed) / range
        X = center + range * Math.sin(a)
        const cross = (x, t) =>
          opposite(x) + (bank(x) - opposite(x)) * (0.47 + 0.24 * Math.cos(t))
        Z = cross(X, a)
        const step = center + range * Math.sin(a + 0.01)
        yaw = Math.atan2(X - step, Z - cross(step, a + 0.01))
      }
      model.visible = Math.hypot(x - X, z - Z) < [520, 760, 1000, 1400][q]
      wake.visible = model.visible && moving
      if (!model.visible) return
      model.position.set(X, -2 + 0.082 * Math.sin(1.8 * time + phase), Z)
      model.rotation.set(
        0.008 * Math.cos(time),
        yaw,
        0.026 * Math.sin(time * 1.26 + phase),
        'YXZ',
      )
      wake.position.set(X, -1.88, Z)
      wake.rotation.y = yaw
      foam.uniforms.time.value = time
    })
  }
  vessel('Launch', dock, 0, 0, 0, true)
  vessel('Cruise', 3450, 485, 6, 0.14)
  vessel('Barge', -3750, 450, 3, 0.36)
  vessel('Tour', 2480, 360, 5, -0.1)
  vessel('Dinghy', 2640, 175, 2, 0)
  vessel('Cruise', 830, 500, 5, 0.22)
  vessel('Launch', 1110, 370, 7, 1.4)
  vessel('Dinghy', 620, 270, 2, -0.45)
  vessel('Tour', -4590, 490, 5, 0)
  vessel('Dinghy', -4610, 130, 1.6, 0.63)
  vessel('Dinghy', dock, 0, 0, 0, 'player')
  return {
    skiff,
    update(t, x, z) {
      for (const move of ships) move(t, x, z)
    },
  }
}
