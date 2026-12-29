import * as T from 'three'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export const tiers = ['low', 'medium', 'high', 'ultra']
export function selectTier(r) {
  const { maxTextureSize, maxTextures } = r.capabilities
  const halfFloat = r.extensions.has('EXT_color_buffer_float')
  const max =
    maxTextureSize < 2048 || maxTextures < 12
      ? 0
      : !halfFloat
        ? 1
        : maxTextureSize < 4096
          ? 2
          : 3
  const saved =
    new URLSearchParams(location.search).get('quality') ||
    localStorage.getItem('central.quality')
  const wanted = tiers.includes(saved)
    ? tiers.indexOf(saved)
    : navigator.deviceMemory <= 4
      ? 1
      : 2
  const q = Math.min(wanted, max)
  const select = document.querySelector('#quality')
  if (!select) return q
  tiers.forEach((t, i) => {
    const opt = new Option(t.toUpperCase(), t)
    opt.disabled = i > max
    select.add(opt)
  })
  select.value = tiers[q]
  select.onchange = () => {
    localStorage.setItem('central.quality', select.value)
    let url = new URL(location.href)
    url.searchParams.set('quality', select.value)
    location.replace(url)
  }
  return q
}
export async function prepare(r, scene, q) {
  const loader = new T.TextureLoader()
  const maps = [
    'asphalt_04',
    'plastered_wall_05',
    'brick_wall_02',
    'concrete_pavement',
    'sparse_grass',
    'dirty_concrete',
  ]
  const aniso = Math.min(r.capabilities.getMaxAnisotropy(), [1, 2, 4, 8][q])
  async function load(id, kind) {
    const tex = await loader.loadAsync(
      new URL(`./surfaces/${maps[id]}_${kind}_1k.jpg`, import.meta.url).href,
    )
    const size = [256, 512, 1024, 1024][q]
    if (size < 1024)
      tex.image = await createImageBitmap(tex.image, {
        resizeWidth: size,
        resizeHeight: size,
        resizeQuality: 'high',
        imageOrientation: 'flipY',
      })
    if (kind === 'diff') tex.colorSpace = T.SRGBColorSpace
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.anisotropy = aniso
    return tex
  }
  const skyPromise = new RGBELoader().loadAsync(
    new URL('./surfaces/kloppenheim_05_puresky_2k.hdr', import.meta.url).href,
  )
  const glbPromise = new GLTFLoader().loadAsync(
    new URL('./fronts.glb', import.meta.url).href,
  )
  const textures = await Promise.all(
    maps.map((_, i) =>
      Promise.all([
        load(i, 'diff'),
        q ? load(i, 'nor_gl') : null,
        q ? load(i, 'arm') : null,
      ]),
    ),
  )
  const sky = await skyPromise
  sky.mapping = T.EquirectangularReflectionMapping
  scene.background = sky
  scene.environment = sky
  scene.environmentIntensity = 0.77
  scene.backgroundIntensity = 0.83
  // Approximate 15:00 local solar time near the December solstice, Patna.
  const lat = (25.62 * Math.PI) / 180,
    dec = (-23.15 * Math.PI) / 180,
    hour = Math.PI / 4
  const dir = new T.Vector3(
    -Math.cos(dec) * Math.sin(hour),
    Math.sin(lat) * Math.sin(dec) +
      Math.cos(lat) * Math.cos(dec) * Math.cos(hour),
    Math.sin(lat) * Math.cos(dec) * Math.cos(hour) -
      Math.cos(lat) * Math.sin(dec),
  ).normalize()
  // Match the sky's brightest azimuth to the directional light.
  const { width, data } = sky.image
  let peak = 0,
    column = 0
  for (let i = 0; i < data.length; i += 4)
    if (data[i] > peak) {
      peak = data[i]
      column = (i / 4) % width
    }
  scene.backgroundRotation.y = scene.environmentRotation.y =
    (column / width - 0.5) * 2 * Math.PI - Math.atan2(dir.z, dir.x)
  r.toneMapping = T.ACESFilmicToneMapping
  r.toneMappingExposure = 0.91
  r.shadowMap.enabled = q > 0
  r.shadowMap.type = q > 1 ? T.PCFSoftShadowMap : T.PCFShadowMap
  const sun = new T.DirectionalLight(0xffe2be, 2.85)
  scene.add(sun, sun.target, new T.HemisphereLight(0xdbeaff, 0xb5a38b, 0.7))
  const span = [45, 50, 63, 90][q],
    size = [512, 1024, 2048, 4096][q]
  sun.castShadow = !!q
  sun.shadow.mapSize.set(size, size)
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 1,
    far: 470,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00009
  sun.shadow.autoUpdate = false
  function follow(x, z) {
    if (sun.target.position.distanceToSquared(new T.Vector3(x, 0, z)) < 25)
      return
    sun.target.position.set(x, 0, z)
    sun.position.copy(sun.target.position).addScaledVector(dir, 220)
    sun.shadow.needsUpdate = true
  }
  scene.fog = new T.FogExp2(0xb5b6ae, 0.0026)
  // Integrate exponential height fog along each viewing ray on Ultra.
  function finish(shader) {
    if (q !== 3) return
    shader.vertexShader =
      'varying vec3 airPoint;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nairPoint=(inverseTransformDirection(mvPosition.xyz,viewMatrix))*length(mvPosition.xyz);',
      )
    shader.fragmentShader =
      'varying vec3 airPoint;\n' +
      shader.fragmentShader.replace(
        '#include <fog_fragment>',
        `
   float k=airPoint.y*.029;
   float integral=abs(k)<.001?1.:(1.-exp(-k))/k;
   float dust=clamp(length(airPoint)*.0012*exp(-cameraPosition.y*.029)*integral,0.,1.);
   float forward=pow(max(0.,dot(normalize(airPoint),vec3(${dir.toArray().map((x) => x.toFixed(5))}))),6.);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.78,.77,.74)+vec3(.22,.17,.09)*forward,dust);
   #include <fog_fragment>`,
      )
  }
  // Project at metre scale per face after instance scaling, so road seams, long
  // wall panels and short curb sections retain the same texel density.
  function surface(id, metres, gain, relief = 0.55, axis = 'face') {
    const [map, normalMap, arm] = textures[id]
    const m = new T.MeshStandardMaterial({
      map,
      normalMap,
      aoMap: arm,
      roughnessMap: arm,
      metalnessMap: arm,
      metalness: 1,
      roughness: 1,
      aoMapIntensity: 0.88,
      normalScale: new T.Vector2(relief, relief),
    })
    if (!arm) {
      m.metalness = 0
      m.roughness = 0.87
    }
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
       #include <uv_vertex>
       mat4 localMatrix=modelMatrix;
       #ifdef USE_INSTANCING
        localMatrix*=instanceMatrix;
       #endif
       vec3 wp=(localMatrix*vec4(position,1.)).xyz;
       vec3 local=position*vec3(length(localMatrix[0].xyz),length(localMatrix[1].xyz),length(localMatrix[2].xyz));
       vec2 metreUV=${axis === 'ground' ? 'wp.xz' : axis === 'dome' ? 'uv*vec2(94.,32.)' : 'abs(normal.y)>.6?wp.xz:vec2(abs(normal.x)>.6?local.z:local.x,wp.y)'}/${metres.toFixed(3)};
       vMapUv=metreUV;
       #ifdef USE_NORMALMAP
        vNormalMapUv=metreUV;vAoMapUv=metreUV;vRoughnessMapUv=metreUV;vMetalnessMapUv=metreUV;
       #endif`,
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb*=' + gain.toFixed(3) + ';',
      )
      if (id === 0 || id === 4 || id === 1 || id === 5) {
        // Mix a second frequency to break repetitions over long runs.
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          vec3 lowBand=texture2D(map,vMapUv.yx*.186+vec2(.23,.41)).rgb;
          ${
            id === 4
              ? 'diffuseColor.rgb*=vec3(.64,1.26,.72)*(.73+lowBand.r*2.2);'
              : id === 0
                ? 'diffuseColor.rgb*=.66+1.64*lowBand.r;'
                : id === 1
                  ? 'diffuseColor.rgb*=clamp(.49+9.3*lowBand.r,.54,1.3);'
                  : 'diffuseColor.rgb*=.83+.65*lowBand.r;'
          }
       `,
        )
      }
      finish(shader)
    }
    m.customProgramCacheKey = () => [id, metres, gain, axis, q].join('/')
    return m
  }
  const parts = {}
  ;(await glbPromise).scene.traverse((o) => {
    if (o.isMesh) parts[o.name] = o.geometry
  })
  return {
    follow,
    dir,
    parts,
    road: surface(0, 4, 0.25, 0.62, 'ground'),
    plaster: surface(1, 4, 5.3),
    brick: surface(2, 1.9, 0.85),
    walk: surface(3, 2.9, 1, 0.45, 'ground'),
    grass: surface(4, 5, 1.22, 0.48, 'ground'),
    stone: surface(5, 4, 1.2),
    dome: surface(1, 6, 7.8, 0.38, 'dome'),
    sand: surface(5, 7, 1.62, 0.45, 'ground'),
  }
}
