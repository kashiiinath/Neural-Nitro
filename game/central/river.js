import { stone } from '../src/patnaMaterials'
import * as T from 'three'
import { Water } from 'three/examples/jsm/objects/Water.js'

export function channel(scene, rows, env, q) {
  const n = 256,
    field = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let u = (x * Math.PI) / 128,
        v = (y * Math.PI) / 128,
        i = (y * n + x) * 4
      field[i] =
        128 +
        9 * Math.sin(u * 7 + v * 4) +
        4 * Math.cos(13 * u + Math.sin(v) * 4)
      field[i + 1] =
        128 +
        8 * Math.cos(v * 11 + Math.sin(u * 6)) +
        6 * Math.sin(v * 23 + u * 5)
      field[i + 2] = 253
      field[i + 3] = 255
    }
  const normals = new T.DataTexture(field, n, n)
  normals.wrapS = normals.wrapT = T.RepeatWrapping
  normals.generateMipmaps = true
  normals.minFilter = T.LinearMipmapLinearFilter
  normals.magFilter = T.LinearFilter
  normals.needsUpdate = true
  const count = rows.length - 1,
    bands = [6,12,22,34][q]
  const geo = new T.PlaneGeometry(1, 1, count, bands)
  for (let j = 0; j <= bands; j++)
    for (let i = 0; i <= count; i++) {
      let [x, start, , end] = rows[i]
      geo.attributes.position.setXYZ(
        j * (count + 1) + i,
        x,
        -T.MathUtils.lerp(start, end, j / bands),
        0,
      )
    }
  const size = [128, 192, 448, 1024][q]
  const river = new Water(geo, {
    textureWidth: size,
    textureHeight: size,
    waterNormals: normals,
    waterColor: 0x536344,
    sunColor: 0xffe3bd,
    sunDirection: env.dir,
    distortionScale: 1.65,
    fog: true,
  })
  river.rotation.x = -Math.PI / 2
  river.position.y = -2
  const m = river.material
  river.name = 'Ganga'
  m.uniforms.size.value = 5
  m.uniforms.grain = { value: stone() }
  m.uniforms.daylight = { value: 1 }
  m.vertexShader =
    'varying float depthFactor;\n' +
    m.vertexShader
      .replace(
        'mirrorCoord = modelMatrix * vec4( position, 1.0 );',
        `
   depthFactor=smoothstep(0.,.29,min(uv.y,1.-uv.y));
   vec3 wave=position;
   vec2 d=normalize(vec2(1.,.35));
   float phase=dot(position.xy,d)*.71-time*2.63;
   wave.xy+=d*.04*cos(phase)*depthFactor;
   wave.z+=depthFactor*(.065*sin(phase)+.024*sin(dot(position.xy,vec2(.45,-1.25))-3.52*time));
   mirrorCoord=modelMatrix*vec4(wave,1.);`,
      )
      .replace(
        'modelViewMatrix * vec4( position, 1.0 )',
        'modelViewMatrix * vec4( wave, 1.0 )',
      )
  m.fragmentShader =
    'varying float depthFactor; uniform sampler2D grain; uniform float daylight;\n' +
    m.fragmentShader
      .replace(
        'vec3 reflectionSample =',
        `
      // Marine Drive's two scrolling grain samples and ripple distortion.
      vec2 p=worldPosition.xz;
      vec2 n=texture2D(grain,p*vec2(.003,.009)+time*vec2(.003,.012)).rg-.5;
      n+=.62*(texture2D(grain,p.yx*vec2(.026,.006)-time*.009).rg-.5);
      float ripple=sin(p.y*1.6+n.x*6.+time*1.5)*.003;
      distortion+=vec2(.018*n.x,.09*n.y+ripple);
      vec3 reflectionSample =`,
      )
      .replace('float rf0 = 0.3;', 'float rf0 = 0.035;')
      .replace(
        'vec3 outgoingLight = albedo;',
        `
   vec3 sediment=mix(vec3(.26,.201,.108),waterColor,depthFactor);
   vec3 base=mix(vec3(.006,.016,.035),sediment*(.75+n.y),daylight);
   float foam=(1.-smoothstep(.0,.004,depthFactor))*smoothstep(.04,.2,n.x+.1*sin(time+p.x));
   vec3 outgoingLight=mix(base,reflectionSample,.18+.79*reflectance)+specularLight*.33+foam*vec3(.33,.29,.21)*daylight;`,
      )
  const renderMirror = river.onBeforeRender
  let rotation = new T.Quaternion(),
    prior = new T.Vector3(Infinity, 0, 0)
  let last = -1
  river.onBeforeRender = function (r, world, camera) {
    if (q === 0 || camera.position.y > 200 || camera.position.z > 825) return
    if (
      m.uniforms.time.value >= last &&
      m.uniforms.time.value - last < [0, 0.12, 0.055, 0.03][q] &&
      prior.distanceToSquared(camera.position) < [0, 9, 4, 1][q] &&
      rotation.angleTo(camera.quaternion) < 0.018
    )
      return
    last = m.uniforms.time.value
    rotation.copy(camera.quaternion)
    prior.copy(camera.position)
    renderMirror.call(this, r, world, camera)
  }
  const fallback = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: 0x596f66,
      roughness: 0.24,
      metalness: 0,
      normalMap: normals,
    }),
  )
  fallback.rotation.x = river.rotation.x
  fallback.position.y = -2
  scene.add(river, fallback)
  return (t, z, aerial) => {
    const daylight = Math.min(1, scene.backgroundIntensity * 1.2)
    m.uniforms.daylight.value = daylight
    m.uniforms.sunColor.value.setHex(0xffe3bd).multiplyScalar(daylight)
    if (q === 0 || aerial || z >= 805) normals.offset.set(0.012 * t, 0.008 * t)
    m.uniforms.time.value = t
    river.visible = q !== 0 && !aerial && z < 805
    fallback.visible = !river.visible
  }
}
