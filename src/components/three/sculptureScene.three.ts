import * as THREE from 'three'

/**
 * Colours for the full-page architectural sculpture, read from CSS custom
 * properties so dark and light themes stay unified in style.css.
 */
export interface SculpturePalette {
  ink: string
  wall: string
  core: string
  metal: string
  rim: string
  beam: string
  dust: string
  fog: string
}

export interface SculptureSceneOptions {
  palette: SculpturePalette
  /** Phone / low-memory WebGL device: fewer dust motes, lower DPR, no AA. */
  mobile: boolean
  /** Polled once per animation frame so no second rAF loop is needed. */
  readScroll?: () => { progress: number; velocity: number }
  /** Polled once per frame for interactive hover focus (e.g. project accent). */
  readFocus?: () => { accent: string | null; zoom: number }
  /** Consumed once per frame for one-shot theme/language kinetic bursts. */
  consumePulse?: () => 'theme' | 'lang' | null
}

export interface SculptureSceneHandle {
  start(): void
  stop(): void
  resize(): void
  setPalette(palette: SculpturePalette): void
  dispose(): void
}

interface Waypoint {
  t: number
  pos: [number, number, number]
  rot: [number, number, number]
  cam: [number, number, number]
  fov: number
  scale: number
  explode: number
}

/**
 * Seven choreographed compositions with dramatic dolly zoom-in / zoom-out &
 * dynamic FOV shifts mapped to page scroll progress (0..1):
 * Hero → About → Experience → Projects → Tech Stack → Achievements → Contact.
 */
const WAYPOINTS: Waypoint[] = [
  // 00 Hero: monumental right-biased presence framing the portrait spread
  { t: 0.0, pos: [1.75, 0.08, -0.55], rot: [0.35, -0.45, 0.12], cam: [0, 0.15, 6.45], fov: 39, scale: 0.94, explode: 0.06 },
  // 01 About: dramatic macro zoom-in on the right bronze rings
  { t: 0.16, pos: [1.9, -0.1, -0.25], rot: [0.95, 0.72, -0.28], cam: [-0.25, 0.2, 4.45], fov: 45, scale: 1.15, explode: 0.24 },
  // 02 Experience: dramatic wide zoom-out & left vertical architectural axis
  { t: 0.34, pos: [-1.85, 0.08, -1.2], rot: [1.42, 1.75, 0.45], cam: [0.3, 0.0, 7.85], fov: 36, scale: 0.88, explode: 0.16 },
  // 03 Projects: exploded architectural zoom-in behind the git commit stream
  { t: 0.54, pos: [0.12, -0.05, -1.05], rot: [0.58, 2.85, -0.22], cam: [0.0, 0.18, 5.15], fov: 44, scale: 1.08, explode: 1.05 },
  // 04 Tech Stack: tight gyroscopic zoom-out reacting to scroll velocity
  { t: 0.72, pos: [-1.5, 0.22, -1.15], rot: [1.18, 4.05, 0.38], cam: [0.18, -0.1, 7.35], fov: 37, scale: 0.88, explode: 0.12 },
  // 05 Achievements: heroic low-angle macro zoom-in with warm bronze rim
  { t: 0.86, pos: [1.25, 0.32, -0.45], rot: [0.65, 4.95, -0.25], cam: [-0.18, -0.28, 4.85], fov: 43, scale: 1.06, explode: 0.38 },
  // 06 Contact: centered monumental finale framing behind the CTA
  { t: 1.0, pos: [0.0, -0.05, -0.95], rot: [0.4, 5.85, 0.0], cam: [0.0, 0.05, 6.1], fov: 39, scale: 1.0, explode: 0.22 },
]

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function luminance(hex: string): number {
  const c = new THREE.Color(hex)
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
}

/** Procedural honed-stone texture for bump & subtle tonal variation. */
function paintStoneTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')

  if (ctx) {
    ctx.fillStyle = '#c8c4bc'
    ctx.fillRect(0, 0, 256, 256)

    for (let i = 0; i < 70; i += 1) {
      const r = 16 + Math.random() * 44
      const x = Math.random() * 256
      const y = Math.random() * 256
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const shade = Math.random() > 0.5 ? 255 : 40
      g.addColorStop(0, `rgba(${shade}, ${shade}, ${shade}, 0.07)`)
      g.addColorStop(1, `rgba(${shade}, ${shade}, ${shade}, 0)`)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 256, 256)
    }

    for (let i = 0; i < 6500; i += 1) {
      const shade = Math.random() > 0.5 ? 255 : 0
      ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.055)`
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1)
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(2, 2)
  tex.anisotropy = anisotropy
  return tex
}

/** Soft radial glow sprite for ambient dust motes. */
function paintDustSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 32
  const ctx = canvas.getContext('2d')

  if (ctx) {
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.45, 'rgba(255,255,255,0.45)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 32, 32)
  }

  return new THREE.CanvasTexture(canvas)
}

/** Two-panel studio lightbox baked via PMREM so brushed bronze catches crisp reflections. */
function buildStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  palette: SculpturePalette,
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(palette.wall)

  const panelGeo = new THREE.PlaneGeometry(8, 8)
  const keyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.beam), side: THREE.DoubleSide })
  const keyPanel = new THREE.Mesh(panelGeo, keyMat)
  keyPanel.position.set(-5, 6, 4)
  keyPanel.lookAt(0, 0, 0)
  envScene.add(keyPanel)

  const rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(palette.rim), side: THREE.DoubleSide })
  const rimPanel = new THREE.Mesh(panelGeo, rimMat)
  rimPanel.position.set(6, -3, -4)
  rimPanel.lookAt(0, 0, 0)
  envScene.add(rimPanel)

  const target = pmrem.fromScene(envScene, 0.04)
  panelGeo.dispose()
  keyMat.dispose()
  rimMat.dispose()
  pmrem.dispose()
  return target
}

/** Evaluates interpolated waypoint state for a given scroll progress (0..1). */
function sampleWaypoints(progress: number) {
  const p = Math.min(Math.max(progress, 0), 1)
  let a = WAYPOINTS[0]!
  let b = WAYPOINTS[WAYPOINTS.length - 1]!

  for (let i = 0; i < WAYPOINTS.length - 1; i += 1) {
    const curr = WAYPOINTS[i]!
    const next = WAYPOINTS[i + 1]!
    if (p >= curr.t && p <= next.t) {
      a = curr
      b = next
      break
    }
  }

  const span = Math.max(0.0001, b.t - a.t)
  const t = smoothstep((p - a.t) / span)

  return {
    pos: [lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t)] as const,
    rot: [lerp(a.rot[0], b.rot[0], t), lerp(a.rot[1], b.rot[1], t), lerp(a.rot[2], b.rot[2], t)] as const,
    cam: [lerp(a.cam[0], b.cam[0], t), lerp(a.cam[1], b.cam[1], t), lerp(a.cam[2], b.cam[2], t)] as const,
    fov: lerp(a.fov, b.fov, t),
    scale: lerp(a.scale, b.scale, t),
    explode: lerp(a.explode, b.explode, t),
  }
}

export function createSculptureScene(
  canvas: HTMLCanvasElement,
  options: SculptureSceneOptions,
): SculptureSceneHandle {
  const { mobile, readScroll, readFocus, consumePulse } = options
  let palette = options.palette
  const disposables: Array<{ dispose(): void }> = []

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !mobile,
    alpha: true,
    powerPreference: 'high-performance',
  })
  // Cap desktop DPR at 1.5: indistinguishable for an ambient background stage
  // while cutting fragment fill rate by ~44% on 2x displays.
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const fog = new THREE.FogExp2(palette.fog, 0.065)
  scene.fog = fog

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 45)
  camera.position.set(0, 0.15, 6.2)

  // Cache PMREM environments by wall colour so toggling dark <-> light is an
  // instant texture swap instead of stalling the View Transition.
  const envCache = new Map<string, THREE.WebGLRenderTarget>()
  function getEnvironment(next: SculpturePalette): THREE.WebGLRenderTarget {
    const key = `${next.wall}|${next.beam}|${next.rim}`
    let target = envCache.get(key)
    if (!target) {
      target = buildStudioEnvironment(renderer, next)
      envCache.set(key, target)
    }
    return target
  }

  scene.environment = getEnvironment(palette).texture
  scene.environmentIntensity = 0.85

  // ── Lights ────────────────────────────────────────────────
  const keyLight = new THREE.DirectionalLight(palette.beam, 2.2)
  keyLight.position.set(-4.5, 5.5, 5.0)
  scene.add(keyLight)

  const rimLight = new THREE.DirectionalLight(palette.rim, 1.9)
  rimLight.position.set(5.5, -2.5, -3.5)
  scene.add(rimLight)

  const bounceLight = new THREE.HemisphereLight(palette.wall, palette.ink, 0.9)
  scene.add(bounceLight)

  const coreGlow = new THREE.PointLight(palette.metal, 1.4, 9, 1.6)
  coreGlow.position.set(0, 0, 0.4)
  scene.add(coreGlow)

  // ── Materials ─────────────────────────────────────────────
  const stoneTex = paintStoneTexture(mobile ? 1 : 4)
  disposables.push(stoneTex)

  const coreMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.core),
    roughness: 0.62,
    metalness: 0.22,
    bumpMap: stoneTex,
    bumpScale: 0.035,
    flatShading: true,
  })
  disposables.push(coreMaterial)

  const bronzeMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.metal),
    roughness: 0.24,
    metalness: 0.9,
  })
  disposables.push(bronzeMaterial)

  const bronzeDarkMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.rim),
    roughness: 0.34,
    metalness: 0.82,
  })
  disposables.push(bronzeDarkMaterial)

  const cageMaterial = new THREE.LineBasicMaterial({
    color: new THREE.Color(palette.rim),
    transparent: true,
    opacity: 0.42,
  })
  disposables.push(cageMaterial)

  // ── Sculpture Hierarchy ───────────────────────────────────
  const sculptureGroup = new THREE.Group()
  scene.add(sculptureGroup)

  // 1. Faceted stone monolith core + bronze wireframe cage
  const coreGeo = new THREE.IcosahedronGeometry(1.06, 1)
  const coreMesh = new THREE.Mesh(coreGeo, coreMaterial)
  sculptureGroup.add(coreMesh)
  disposables.push(coreGeo)

  const cageSource = new THREE.IcosahedronGeometry(1.22, 1)
  const cageGeo = new THREE.EdgesGeometry(cageSource, 12)
  cageSource.dispose()
  const cageLines = new THREE.LineSegments(cageGeo, cageMaterial)
  sculptureGroup.add(cageLines)
  disposables.push(cageGeo)

  // 2. Three precision architectural rings (gyroscopic astrolabe)
  const ringSpecs = [
    { radius: 1.68, tube: 0.022, tilt: [0.45, 0.2, 0.0], mat: bronzeMaterial },
    { radius: 2.18, tube: 0.015, tilt: [-0.62, 0.55, 0.3], mat: bronzeDarkMaterial },
    { radius: 2.74, tube: 0.011, tilt: [0.95, -0.35, -0.5], mat: bronzeMaterial },
  ] as const

  const ringGroups: THREE.Group[] = []
  const tickGeo = new THREE.BoxGeometry(0.018, 0.08, 0.018)
  disposables.push(tickGeo)

  for (let i = 0; i < ringSpecs.length; i += 1) {
    const spec = ringSpecs[i]!
    const group = new THREE.Group()
    group.rotation.set(spec.tilt[0], spec.tilt[1], spec.tilt[2])

    const ringGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 16, mobile ? 64 : 112)
    const ringMesh = new THREE.Mesh(ringGeo, spec.mat)
    group.add(ringMesh)
    disposables.push(ringGeo)

    // Precision architectural ticks at cardinal points on the ring
    const tickCount = i === 2 ? 12 : 4
    for (let k = 0; k < tickCount; k += 1) {
      const angle = (k / tickCount) * Math.PI * 2
      const tick = new THREE.Mesh(tickGeo, bronzeMaterial)
      tick.position.set(Math.cos(angle) * spec.radius, Math.sin(angle) * spec.radius, 0)
      tick.rotation.z = angle + Math.PI / 2
      group.add(tick)
    }

    sculptureGroup.add(group)
    ringGroups.push(group)
  }

  // 3. Orbiting geometric shards that expand on scroll velocity / Projects section
  const shardCount = mobile ? 6 : 10
  const shardGeo = new THREE.OctahedronGeometry(0.085, 0)
  disposables.push(shardGeo)

  interface ShardItem {
    mesh: THREE.Mesh
    baseRadius: number
    angle: number
    elevation: number
    speed: number
    spin: number
  }
  const shards: ShardItem[] = []
  const shardGroup = new THREE.Group()
  sculptureGroup.add(shardGroup)

  for (let i = 0; i < shardCount; i += 1) {
    const angle = (i / shardCount) * Math.PI * 2
    const baseRadius = 1.9 + (i % 3) * 0.48
    const elevation = ((i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.18))
    const mesh = new THREE.Mesh(shardGeo, i % 2 === 0 ? bronzeMaterial : coreMaterial)
    const scale = 0.7 + (i % 3) * 0.35
    mesh.scale.setScalar(scale)
    shardGroup.add(mesh)

    shards.push({
      mesh,
      baseRadius,
      angle,
      elevation,
      speed: (i % 2 === 0 ? 1 : -1) * (0.12 + (i % 4) * 0.03),
      spin: 0.4 + (i % 3) * 0.25,
    })
  }

  // 4. Atmospheric dust field
  const dustCount = mobile ? 55 : 130
  const dustPositions = new Float32Array(dustCount * 3)
  const dustPhases = new Float32Array(dustCount)
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 14
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 9
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5
    dustPhases[i] = Math.random() * Math.PI * 2
  }
  const dustGeo = new THREE.BufferGeometry()
  const dustAttr = new THREE.BufferAttribute(dustPositions, 3)
  dustGeo.setAttribute('position', dustAttr)
  disposables.push(dustGeo)

  const dustSprite = paintDustSprite()
  disposables.push(dustSprite)

  const dustMaterial = new THREE.PointsMaterial({
    color: new THREE.Color(palette.dust),
    map: dustSprite,
    size: mobile ? 0.05 : 0.065,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  disposables.push(dustMaterial)

  const dustPoints = new THREE.Points(dustGeo, dustMaterial)
  scene.add(dustPoints)

  // ── Theme Tuning ──────────────────────────────────────────
  function applyTuning(next: SculpturePalette): void {
    const day = THREE.MathUtils.clamp((luminance(next.wall) - 0.04) / 0.5, 0, 1)

    // Night: gleaming bronze + deep obsidian + additive dust.
    // Day: airy carved travertine + soft champagne-bronze + denser plaster fog
    // so the canvas stays at opacity: 1 (zero CSS opacity compositing penalty)
    // while keeping dark text effortlessly legible.
    coreMaterial.roughness = lerp(0.58, 0.84, day)
    coreMaterial.metalness = lerp(0.24, 0.04, day)
    bronzeMaterial.roughness = lerp(0.22, 0.42, day)
    bronzeMaterial.metalness = lerp(0.92, 0.62, day)
    bronzeDarkMaterial.roughness = lerp(0.32, 0.48, day)
    bronzeDarkMaterial.metalness = lerp(0.84, 0.56, day)
    cageMaterial.opacity = lerp(0.42, 0.2, day)

    fog.density = lerp(0.065, 0.105, day)

    keyLight.intensity = lerp(2.2, 1.6, day)
    rimLight.intensity = lerp(2.0, 1.0, day)
    bounceLight.intensity = lerp(0.85, 1.5, day)
    coreGlow.intensity = lerp(1.5, 0.25, day)
    scene.environmentIntensity = lerp(0.92, 0.55, day)

    // Dust motes add magic in dark mode; hide them in daylight to save alpha fill.
    dustPoints.visible = day < 0.5
    dustMaterial.opacity = lerp(0.34, 0.0, day)
    dustMaterial.needsUpdate = true
  }

  applyTuning(palette)

  // ── Scroll, Focus & Pointer State ─────────────────────────
  let targetScroll = 0
  let smoothScroll = 0
  let targetVelocity = 0
  let smoothVelocity = 0
  let spinImpulse = 0
  let smoothFocusZoom = 0
  let pulseSpin = 0
  let pulseBurst = 0
  let currentFov = 39
  let activeAccentKey: string | null = null

  const baseRimColor = new THREE.Color(palette.rim)
  const baseMetalColor = new THREE.Color(palette.metal)
  const targetRimColor = new THREE.Color(palette.rim)
  const targetGlowColor = new THREE.Color(palette.metal)

  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 }
  let isPortrait = false

  function onPointerMove(e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return
    pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2
    pointer.targetY = (e.clientY / window.innerHeight - 0.5) * 2
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true })

  // ── Render Loop + Performance Governor ────────────────────
  const clock = new THREE.Clock()
  let raf = 0
  let frames = 0
  let elapsed = 0
  let degraded = false
  let minFrame = 0
  let lastDraw = 0

  function degrade(): void {
    degraded = true
    renderer.setPixelRatio(1)
    dustMaterial.opacity *= 0.6
    minFrame = 1000 / 30
  }

  function frame(): void {
    raf = requestAnimationFrame(frame)

    const now = performance.now()
    if (minFrame && now - lastDraw < minFrame) return
    lastDraw = now

    const delta = Math.min(clock.getDelta(), 0.05)
    const time = clock.elapsedTime

    if (readScroll) {
      const m = readScroll()
      targetScroll = Math.min(Math.max(m.progress, 0), 1)
      targetVelocity = Math.max(-1, Math.min(1, m.velocity))
    }

    // Interactive hover focus (e.g. hovering a project commit card)
    let targetFocusZoom = 0
    if (readFocus) {
      const f = readFocus()
      targetFocusZoom = f.zoom
      if (f.accent !== activeAccentKey) {
        activeAccentKey = f.accent
        if (f.accent) {
          targetRimColor.set(f.accent)
          targetGlowColor.set(f.accent)
        } else {
          targetRimColor.copy(baseRimColor)
          targetGlowColor.copy(baseMetalColor)
        }
      }
    }
    smoothFocusZoom += (targetFocusZoom - smoothFocusZoom) * 0.08
    rimLight.color.lerp(targetRimColor, 0.07)
    coreGlow.color.lerp(targetGlowColor, 0.07)
    cageMaterial.color.lerp(targetRimColor, 0.07)

    // One-shot kinetic burst triggered by theme or language switches
    if (consumePulse) {
      const pulse = consumePulse()
      if (pulse === 'theme') {
        pulseSpin += 3.6
        pulseBurst = Math.min(1.2, pulseBurst + 0.85)
      } else if (pulse === 'lang') {
        pulseSpin -= 2.4
        pulseBurst = Math.min(1.0, pulseBurst + 0.55)
      }
    }
    pulseSpin *= 0.92
    pulseBurst *= 0.91
    if (Math.abs(pulseSpin) < 0.002) pulseSpin = 0
    if (pulseBurst < 0.002) pulseBurst = 0
    spinImpulse += pulseSpin * delta * 3.2

    // Smoothly ease scroll progress and velocity so motion has sculptural weight
    smoothScroll += (targetScroll - smoothScroll) * 0.075
    smoothVelocity += (targetVelocity - smoothVelocity) * 0.08
    spinImpulse += smoothVelocity * delta * 2.4

    pointer.x += (pointer.targetX - pointer.x) * 0.05
    pointer.y += (pointer.targetY - pointer.y) * 0.05

    const wp = sampleWaypoints(smoothScroll)
    const xScale = isPortrait ? 0.28 : 1

    // Position & scale the sculpture according to the active scroll waypoint
    sculptureGroup.position.set(
      wp.pos[0] * xScale + pointer.x * 0.22,
      wp.pos[1] - pointer.y * 0.16 + Math.sin(time * 0.45) * 0.06,
      wp.pos[2] + smoothFocusZoom * 0.45,
    )
    sculptureGroup.scale.setScalar((wp.scale + smoothFocusZoom * 0.12) * (isPortrait ? 0.78 : 1))

    // Primary rotation driven by scroll waypoint + velocity impulse + subtle pointer lean
    sculptureGroup.rotation.set(
      wp.rot[0] + pointer.y * 0.18 + smoothFocusZoom * 0.12,
      wp.rot[1] + spinImpulse * 0.35 + pointer.x * 0.24 + smoothFocusZoom * 0.28,
      wp.rot[2],
    )

    // Core subtle counter-rotation and exploded cage breathing
    coreMesh.rotation.y = time * 0.14 + smoothScroll * 2.2
    coreMesh.rotation.x = time * 0.09
    const cageScale =
      1 + wp.explode * 0.24 + Math.abs(smoothVelocity) * 0.06 + smoothFocusZoom * 0.14 + pulseBurst * 0.28
    cageLines.scale.setScalar(cageScale)
    cageLines.rotation.y = -time * 0.1 - smoothScroll * 1.4

    // Rings rotate independently and expand radially when `explode` rises
    for (let i = 0; i < ringGroups.length; i += 1) {
      const ring = ringGroups[i]!
      const dir = i % 2 === 0 ? 1 : -1
      const ringExpand =
        1 +
        wp.explode * (0.14 + i * 0.09) +
        Math.abs(smoothVelocity) * 0.04 +
        smoothFocusZoom * 0.06 +
        pulseBurst * (0.12 + i * 0.08)
      ring.scale.setScalar(ringExpand)
      ring.rotation.z = dir * (time * (0.1 + i * 0.04) + smoothScroll * (2.6 + i * 1.1) + spinImpulse * 0.25)
    }

    // Orbiting architectural shards
    const shardBoost =
      1 + wp.explode * 0.48 + Math.abs(smoothVelocity) * 0.16 + smoothFocusZoom * 0.2 + pulseBurst * 0.42
    for (const s of shards) {
      const a = s.angle + time * s.speed + smoothScroll * 2.0 * Math.sign(s.speed)
      const r = s.baseRadius * shardBoost
      s.mesh.position.set(
        Math.cos(a) * r,
        s.elevation * shardBoost + Math.sin(time * 0.7 + s.angle) * 0.08,
        Math.sin(a) * r,
      )
      s.mesh.rotation.x = time * s.spin + smoothScroll * 3.0
      s.mesh.rotation.y = time * s.spin * 0.7
    }

    // Camera dolly zoom-in / zoom-out + dynamic FOV breathing
    const targetFov = wp.fov + (isPortrait ? 8 : 0) + smoothFocusZoom * 3.5
    if (Math.abs(targetFov - currentFov) > 0.015) {
      currentFov += (targetFov - currentFov) * 0.08
      camera.fov = currentFov
      camera.updateProjectionMatrix()
    }

    camera.position.set(
      wp.cam[0] + pointer.x * 0.18,
      wp.cam[1] - pointer.y * 0.12,
      wp.cam[2] - smoothFocusZoom * 0.75,
    )
    camera.lookAt(sculptureGroup.position.x * 0.25, sculptureGroup.position.y * 0.25, -0.6)

    // Dust drifts calmly with slight scroll parallax (only simulated when visible)
    if (dustPoints.visible) {
      const arr = dustAttr.array as Float32Array
      for (let i = 0; i < dustCount; i += 1) {
        const idx = i * 3
        arr[idx + 1] = (arr[idx + 1] ?? 0) + delta * 0.055 - smoothVelocity * delta * 0.65
        arr[idx] = (arr[idx] ?? 0) + Math.sin(time * 0.35 + (dustPhases[i] ?? 0)) * 0.0012
        if ((arr[idx + 1] ?? 0) > 4.6) arr[idx + 1] = -4.6
        if ((arr[idx + 1] ?? 0) < -4.6) arr[idx + 1] = 4.6
      }
      dustAttr.needsUpdate = true
    }

    if (!degraded && delta > 0) {
      frames += 1
      elapsed += delta
      if (frames === 120) {
        if (elapsed / frames > 0.032) degrade()
        frames = 0
        elapsed = 0
      }
    }

    renderer.render(scene, camera)
  }

  function resize(): void {
    const width = canvas.clientWidth || window.innerWidth || 1
    const height = canvas.clientHeight || window.innerHeight || 1
    renderer.setSize(width, height, false)

    isPortrait = width / height < 0.85
    camera.fov = isPortrait ? 48 : 39
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  function setPalette(next: SculpturePalette): void {
    palette = next
    fog.color.set(next.fog)
    coreMaterial.color.set(next.core)
    bronzeMaterial.color.set(next.metal)
    bronzeDarkMaterial.color.set(next.rim)
    cageMaterial.color.set(next.rim)
    keyLight.color.set(next.beam)
    rimLight.color.set(next.rim)
    bounceLight.color.set(next.wall)
    bounceLight.groundColor.set(next.ink)
    coreGlow.color.set(next.metal)
    dustMaterial.color.set(next.dust)

    baseRimColor.set(next.rim)
    baseMetalColor.set(next.metal)
    if (!activeAccentKey) {
      targetRimColor.copy(baseRimColor)
      targetGlowColor.copy(baseMetalColor)
    }

    applyTuning(next)

    scene.environment = getEnvironment(next).texture

    // Reset governor counters so the theme View Transition never falsely locks
    // the scene into 30fps degraded mode.
    frames = 0
    elapsed = 0
    clock.getDelta()
  }

  resize()

  return {
    start() {
      if (raf) return
      clock.start()
      frame()
    },
    stop() {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      clock.stop()
    },
    resize,
    setPalette,
    dispose() {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      window.removeEventListener('pointermove', onPointerMove)
      for (const target of envCache.values()) target.dispose()
      envCache.clear()
      for (const item of disposables) item.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
