import * as T from 'three'
import { Run, Course, HEIGHT, exitType, takeoff } from './game'

function paint(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const white = 0xf6faff,
  dark = 0x213751,
  orange = 0xff600c,
  steel = 0x9daec2
const v = (...a: number[]) => new T.Vector3(...a)
const cube = new T.BoxGeometry(),
  globe = new T.DodecahedronGeometry(1, 0)
const dummy = new T.Object3D()
class Batch {
  matrices: T.Matrix4[] = []
  colors: T.Color[] = []
  constructor(public shape: T.BufferGeometry = cube) {}
  put(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    angle = 0,
    tilt = 0,
  ) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(0, angle, tilt)
    dummy.updateMatrix()
    this.matrices.push(dummy.matrix.clone())
    this.colors.push(new T.Color(c))
  }
  add(scene: T.Object3D, material: T.Material) {
    const mesh = new T.InstancedMesh(this.shape, material, this.colors.length)
    this.matrices.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, this.colors[i])
    })
    scene.add(mesh)
    return mesh
  }
}

function windows() {
  const r = random(31)
  return paint(512, 2048, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 2048)
    for (const [a, b] of [
      [0, '#2469a0'],
      [0.19, '#7db7e0'],
      [0.28, '#d1e6f7'],
      [0.34, '#5290c0'],
      [0.62, '#16385c'],
      [1, '#698faf'],
    ] as const)
      g.addColorStop(a, b)
    c.fillStyle = g
    c.fillRect(0, 0, 512, 2048)
    for (let x = 0; x < 512; x += 32) {
      c.fillStyle = 'rgba(10,35,64,' + r() * 0.4 + ')'
      c.fillRect(x, 0, 32, 2048)
      c.fillStyle = '#c6eaff66'
      c.fillRect(x, 0, 2, 2048)
      for (let y = 0; y < 2048; y += 32) {
        c.fillStyle = r() > 0.5 ? '#abdcff16' : '#15345926'
        c.fillRect(x, y, 31, 32)
        c.fillStyle = '#0c305480'
        c.fillRect(x, y, 32, 3)
        if (r() > 0.94) {
          c.fillStyle = '#efffff9c'
          c.fillRect(x + 2, y + 8, 28, 3)
        }
      }
    }
  })
}
function city(scene: T.Scene) {
  const r = random(214),
    frame = new Batch(),
    glass = new Batch(),
    trees = new Batch(globe)
  function tower(x: number, z: number, top: number, w: number) {
    const h = top + 115,
      d = w * (0.66 + r() * 0.47),
      rot = r() * 0.8 - 0.4
    const piece = (
      dx: number,
      y: number,
      dz: number,
      a: number,
      b: number,
      c: number,
      col: number,
      batch = frame,
    ) =>
      batch.put(
        x + dx * Math.cos(rot) + dz * Math.sin(rot),
        y,
        z + dz * Math.cos(rot) - dx * Math.sin(rot),
        a,
        b,
        c,
        col,
        rot,
      )
    piece(0, top - h / 2, 0, w - 0.34, h, d, r() > 0.28 ? white : 0x9dbcd7, glass)
    const fin = w * 0.095
    for (const side of [-1, 1]) {
      piece((side * (w - fin)) / 2, top - h / 2, 0, fin, h + 2, d + 0.65, white)
      piece(side * (w * 0.5 - fin * 0.4), top - h / 2, 0, fin * 1.28, h * 0.97, d * 0.52, steel)
      piece(side * w * 0.29, top - h / 2, 0, 0.19, h, d + 0.21, white)
    }
    piece(0, top, 0, w + 0.65, 1.7, d + 1, white)
    for (let i = 0; i < 5; i++) {
      const y = top - 6 - i * 13
      piece(0, y, 0, w + 0.25, 0.52, d + 0.35, white)
      piece(0, y - 0.52, 0, w + 0.18, 0.52, d + 0.24, dark)
    }
    if (top > 18 && w > 12) {
      const halo = new T.Mesh(
        new T.TorusGeometry(w * 0.93, 0.35, 6, 48),
        new T.MeshLambertMaterial({ color: white }),
      )
      halo.rotation.x = Math.PI / 2
      halo.position.set(x, top - 7, z)
      scene.add(halo)
      for (let a = 0; a < 6; a++) {
        const angle = (a * Math.PI) / 3
        frame.put(
          x + Math.sin(angle) * w * 0.69,
          top - 7,
          z + Math.cos(angle) * w * 0.69,
          0.55,
          0.53,
          w * 0.51,
          white,
          angle,
        )
      }
      piece(0, top + 4, 0, w * 0.46, 9, d * 0.47, white, glass)
      piece(0, top + 11, 0, w * 0.27, 10, d * 0.31, white)
      piece(0, top + 17, 0, 0.71, 20, 0.7, white)
      piece(0, top + 29, 0, 0.18, 14, 0.17, steel)
    }
    if (r() > 0.46) {
      piece(0, top + 3, 0, w * 0.63, 6, d * 0.66, white, glass)
      piece(0, top + 6, 0, w * 0.68, 0.85, d * 0.73, white)
      piece(-w * 0.2, top + 9, 0, 0.9, 12, 1.2, white)
      piece(-w * 0.2, top + 17, 0, 0.17, 11, 0.17, steel)
    } else {
      for (let j = 0; j < 14; j++) {
        const t = r() * 6.28,
          a = 0.6 + r() * 0.9
        trees.put(
          x + Math.sin(t) * w * 0.36,
          top + 1.2,
          z + Math.cos(t) * d * 0.35,
          a,
          a * 1.45,
          a,
          r() > 0.6 ? 0xaec347 : 0x559247,
          t,
        )
      }
    }
    if (r() > 0.48) {
      const y = top - 11
      piece(-w * 0.22, y, d * 0.5 + 0.62, w * 0.23, 21, 0.3, orange)
      for (let j = 0; j < 3; j++)
        piece(-w * (0.29 - j * 0.07), y + 3 + j * 0.83, d * 0.5 + 0.8, w * 0.072, 1.22, 0.13, white)
    }
  }
  for (let i = 0; i < 145; i++) {
    const x = (i % 2 ? 1 : -1) * (54 + r() * 136)
    tower(x, 100 - r() * 640, r() * 114 - 40, 8 + r() * 23)
  }
  for (let j = 0; j < 14; j++)
    for (const side of [-1, 1]) {
      tower((34 + r() * 14) * side, 50 - j * 37 + r() * 10, r() * 58 - 21, 9 + r() * 9)
    }
  for (let i = 0; i < 24; i++) tower(r() * 34 - 17, -i * 20, -32 - r() * 44, 7 + r() * 14)
  tower(6, -487, 93, 28)
  tower(-20, -442, 61, 22)
  // Suspend two rail lines over the city on sinuous viaducts.
  const trains: { curve: T.CatmullRomCurve3; train: T.Group }[] = []
  for (const side of [-1, 1]) {
    const pts = []
    for (let i = 0; i <= 60; i++) {
      const x = side * (21 + Math.sin(i * 0.44) * 4),
        y = side === 1 ? 13 + Math.sin(i * 0.39) * 5 : -9 + Math.sin(i * 0.26) * 4,
        z = 100 - 10 * i
      pts.push(v(x, y, z))
      if (i % 4 === 0) frame.put(x, y - 27, z, 1.1, 53, 1.1, white)
    }
    const curve = new T.CatmullRomCurve3(pts)
    for (let j = 0; j < 2; j++) {
      const mesh = new T.Mesh(
        new T.TubeGeometry(curve, 160, j ? 0.88 : 1.14, 8, false),
        new T.MeshLambertMaterial({ color: j ? dark : white }),
      )
      mesh.position.y = j ? 0.45 : 0
      scene.add(mesh)
    }
    const train = new T.Group()
    for (let i = 0; i < 4; i++) {
      const cabin = new T.Mesh(
        new T.CapsuleGeometry(1.18, 6, 4, 10),
        new T.MeshLambertMaterial({ color: white }),
      )
      cabin.rotation.x = Math.PI / 2
      cabin.position.z = i * 8
      train.add(cabin)
      for (const s of [-1, 1]) {
        const strip = new T.Mesh(cube, new T.MeshLambertMaterial({ color: dark }))
        strip.scale.set(0.14, 0.58, 6.2)
        strip.position.set(s * 1.14, 0.15, i * 8)
        train.add(strip)
      }
    }
    scene.add(train)
    trains.push({ train, curve })
  }
  frame.add(scene, new T.MeshLambertMaterial())
  glass.add(scene, new T.MeshLambertMaterial({ map: windows() }))
  trees.add(scene, new T.MeshLambertMaterial({ flatShading: true }))
  return trains
}

function deckTexture(track: Course, i: number) {
  const d = track.decks[i],
    type = exitType(track, i),
    next = track.decks[i + 1]
  const len = d.end - d.start
  const blue = type === 'flip',
    color = blue ? '#0097cf' : '#ff5708'
  const r = random(234)
  return paint(768, 2048, (c) => {
    c.scale(768 / d.width, 2048 / len)
    const w = d.width
    c.fillStyle = '#b3c5d5'
    c.fillRect(0, 0, w, len)
    const n = Math.floor(len / 3)
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < n; b++) {
        const x = (w * a) / 4,
          y = (b * len) / n
        c.fillStyle = ['#e1e8f0', '#eef2f7', '#e9eff4'][Math.floor(r() * 3)]
        c.fillRect(x + 0.009, y + 0.009, w / 4 - 0.018, len / n - 0.018)
        c.fillStyle = '#9eb0c2'
        for (let t = 0; t < 2; t++) c.fillRect(x + 0.11 + t * 0.1, y + 0.14, 0.05, 0.05)
      }
    for (let s = 0; s < 2; s++) {
      c.save()
      if (s) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      c.fillStyle = '#21364b'
      c.fillRect(0, 0, 0.24, len)
      c.fillStyle = color
      c.fillRect(0.31, 0, 0.12, len)
      for (let k = 0; k < len; k += 0.6) c.fillRect(0.49, k, 0.14, 0.074)
      c.restore()
    }
    c.fillStyle = color
    c.fillRect(0, 0, w, 0.45)
    c.fillStyle = '#202e41'
    c.fillRect(0.2, 0.52, w - 0.4, 0.075)
    const shade = c.createLinearGradient(0, 0, w, 0)
    for (const edge of [0, 1]) {
      shade.addColorStop(edge, '#18355855')
      shade.addColorStop(edge === 0 ? 0.12 : 0.88, '#334e7700')
    }
    c.fillStyle = shade
    c.fillRect(0, 0, w, len)
    c.fillStyle = '#4869a73a'
    c.beginPath()
    c.moveTo(w, len - 3.9)
    c.lineTo(w - 1.36, len - 3.1)
    c.lineTo(w - 1.36, len)
    c.lineTo(w, len)
    c.fill()
    if (i % 3 === 0) {
      c.beginPath()
      c.moveTo(w, len - 4.2)
      c.lineTo(w - 4.8, len - 1.3)
      c.lineTo(w - 3.6, len - 1.35)
      c.lineTo(w, len - 3.9)
      c.fill()
    }
    c.translate(w / 2, 0)
    if (type === 'finish') {
      for (let k = 0; k < 12; k++)
        for (let j = 0; j < 2; j++) {
          c.fillStyle = (k + j) % 2 ? '#192937' : 'white'
          c.fillRect((k * w) / 12 - w / 2, 8 + (j * w) / 12, w / 12, w / 12)
        }
    } else {
      c.save()
      c.scale(1, takeoff(track, i) / 5.55)
      c.fillStyle = color
      c.beginPath()
      c.moveTo(-1.6, 0)
      c.lineTo(1.6, 0)
      c.lineTo(1.6, 5.1)
      c.lineTo(1.16, 5.55)
      c.lineTo(-1.6, 5.55)
      c.fill()
      c.fillStyle = 'white'
      for (let j = 0; j < 3; j++) {
        const y = 1 + j * 1.22
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(1.04, y + 0.56)
        c.lineTo(1.04, y + 1.09)
        c.lineTo(0, y + 0.55)
        c.lineTo(-1.04, y + 1.09)
        c.lineTo(-1.04, y + 0.56)
        c.fill()
      }
      c.restore()
      c.fillStyle = '#293c54'
      c.font = '900 0.92px Arial'
      c.textAlign = 'center'
      c.save()
      c.scale(d.up, 1)
      c.fillText(type.toUpperCase(), 0, 7)
      c.restore()
      const delta = next.x - d.x
      for (let k = 0; k < 3; k++) {
        c.save()
        c.translate(0, 9 + k * 2.3)
        c.rotate(Math.atan2(delta, 10))
        c.fillStyle = color
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(0.64, 0.55)
        c.lineTo(0, 0.33)
        c.lineTo(-0.64, 0.55)
        c.fill()
        c.restore()
      }
    }
  })
}

function route(track: Course) {
  const group = new T.Group(),
    parts = new Batch()
  track.decks.forEach((d, i) => {
    const l = d.end - d.start,
      w = d.width,
      z = -(d.start + d.end) / 2,
      u = d.up,
      y = u === 1 ? 0 : HEIGHT
    const type = exitType(track, i),
      color = type === 'flip' ? 0x09c8ff : orange
    const top = new T.Mesh(
      new T.PlaneGeometry(w, l),
      new T.MeshBasicMaterial({ map: deckTexture(track, i), side: T.DoubleSide }),
    )
    top.rotation.x = -Math.PI / 2
    top.position.set(d.x, y, z)
    group.add(top)
    const piece = (
      x: number,
      h: number,
      dz: number,
      a: number,
      b: number,
      c: number,
      col: number,
      tilt = 0,
    ) => parts.put(d.x + x, y + h * u, z + dz, a, b, c, col, 0, tilt * u)
    piece(0, -0.27, 0, w, 0.53, l, white)
    piece(0, -0.71, 0, w - 0.22, 0.4, l - 0.24, dark)
    piece(0, -1.13, 0, w - 0.12, 0.46, l - 0.13, steel)
    for (let a = 0; a < 10; a++) {
      piece(
        (w * (a - 4.5)) / 10,
        -0.28,
        l / 2 + 0.02,
        w * 0.071,
        0.15,
        0.07,
        a === 4 || a === 5 ? orange : steel,
      )
    }
    if (u === 1) {
      piece(0, -33, 0, w * 0.72, 63.5, l * 0.72, 0x42628a)
      for (const side of [-1, 1]) {
        piece(side * w * 0.34, -33, 0, 0.62, 63.5, l * 0.8, white)
        piece(side * w * 0.25, -33, 0, 0.22, 63.5, l * 0.78, steel)
      }
      for (let j = 0; j < 10; j++) piece(0, -3 - j * 2.8, 0, w * 0.7, 0.13, l * 0.74, steel)
    } else {
      for (const side of [-1, 1]) piece(side * w * 0.34, -3.3, 0, 0.55, 4.3, l * 0.73, white)
    }
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.12)
      for (let j = 1; j < l; j += 2.5) piece(x, -0.72, j - l / 2, 0.2, 0.17, 1.9, orange)
      piece(x, 0.08, 0, 0.22, 0.17, l, steel)
      piece(x, 0.12, -l / 2 + 2, 0.25, 0.27, 4, color)
      piece(x, 1.1, -l / 2 + 0.25, 0.28, 2.2, 0.42, dark)
      piece(x, 1.31, -l / 2 + 0.48, 0.19, 1.62, 0.06, color)
      piece(x, 2.32, -l / 2 + 0.25, 0.28, 0.3, 0.42, color)
      piece(x, 0.35, l / 2 - 2, 0.18, 0.7, 3.8, white)
      piece(x, 0.72, l / 2 - 2, 0.22, 0.05, 3.8, orange)
      if (i % 3 === 0) {
        piece(x, 2.2, l / 2 - 4, 0.12, 4.4, 0.12, dark)
        piece(x + side * 0.65, 2.87, l / 2 - 4, 1.26, 3, 0.08, orange)
        for (let j = -1; j <= 1; j++)
          piece(x + side * 0.65 + j * 0.25, 3.2, l / 2 - 3.94, 0.15, 0.69, 0.04, white, -0.41)
      }
    }
    if (type === 'flip') {
      for (let j = 0; j < 2; j++) {
        const ring = new T.Mesh(
          new T.TorusGeometry(3.56 + j * 0.23, j ? 0.038 : 0.114, 8, 64),
          new T.MeshBasicMaterial({ color: j ? 0xe6fdff : 0x04cbff }),
        )
        ring.position.set(d.x, HEIGHT / 2, -d.end - 0.6)
        group.add(ring)
      }
    }
    if (i === track.decks.length - 1) {
      for (const side of [-1, 1]) piece(side * w * 0.48, 3, -l / 2 + 8, 0.45, 6, 0.64, orange)
      const flag = paint(1024, 128, (c) => {
        c.fillStyle = '#111927'
        c.fillRect(0, 0, 1024, 128)
        c.fillStyle = 'white'
        c.font = 'italic 900 94px Arial'
        c.textAlign = 'center'
        c.fillText('F I N I S H', 512, 99)
        for (const x of [0, 864])
          for (let a = 0; a < 5; a++)
            for (let b = 0; b < 4; b++) if ((a + b) % 2) c.fillRect(x + a * 32, b * 32, 32, 32)
      })
      const line = new T.Mesh(new T.PlaneGeometry(w, 1.5), new T.MeshBasicMaterial({ map: flag }))
      line.position.set(d.x, y + 5.7 * u, -track.finish)
      line.rotation.z = u === 1 ? 0 : Math.PI
      group.add(line)
    }
  })
  parts.add(group, new T.MeshLambertMaterial())
  return group
}

export class World {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(75, 1, 0.12, 670)
  road?: T.Group
  current?: Course
  trains: ReturnType<typeof city>
  roll = 0
  land = 0
  phase = 0
  fly = 0
  sky = new T.TextureLoader().load('/sky.png')
  flecks = new T.InstancedMesh(globe, new T.MeshBasicMaterial({ color: orange }), 136)
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
    this.sky.mapping = T.EquirectangularReflectionMapping
    this.sky.colorSpace = T.SRGBColorSpace
    this.scene.background = this.sky
    this.scene.backgroundRotation.y = 1.1
    this.scene.fog = new T.FogExp2(0xcde6ff, 0.0068)
    const sun = new T.DirectionalLight(0xfff4df, 2.65)
    sun.position.set(-70, 96, 54)
    this.flecks.frustumCulled = false
    this.scene.add(new T.HemisphereLight(0xe5f2ff, 0xb9d5ff, 1.95), sun, this.flecks)
    this.trains = city(this.scene)
  }
  resize(quality: string) {
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality === 'High' ? 2 : quality === 'Low' ? 0.75 : 1.25),
    )
    this.renderer.setSize(innerWidth, innerHeight, false)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
  start(track: Course) {
    this.roll = this.phase = this.land = 0
    this.fly = 1
    if (this.current === track) return
    if (this.road) {
      this.scene.remove(this.road)
      this.road.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          if (obj.geometry !== cube) obj.geometry.dispose()
          obj.material.map?.dispose()
          obj.material.dispose()
          if (obj instanceof T.InstancedMesh) obj.dispose()
        }
      })
    }
    this.current = track
    this.road = route(track)
    this.scene.add(this.road)
  }
  draw(run: Run, dt: number, time: number, reduced: boolean, fov: number) {
    const cam = this.camera,
      u = run.up
    const target = u === 1 ? 0 : Math.PI
    this.roll = reduced ? target : T.MathUtils.damp(this.roll, target, 10, dt)
    this.fly = reduced || run.started ? 0 : Math.max(0, this.fly - dt * 1.24)
    this.land *= Math.exp(-dt * 12)
    this.phase += dt * run.speed * 1.8
    const motion = reduced ? 0 : 1
    const bob =
      motion * ((run.ground ? Math.sin(this.phase) * Math.min(run.speed, 12) * 0.0025 : 0) - this.land)
    const dive = this.fly ** 3
    // Rotate about the runner's centre so the eye cannot clip into the deck.
    const eye = run.y + (run.canFlip ? u : 1 - (2 * run.y) / HEIGHT) * (1.64 + bob)
    cam.position.set(run.x, eye + 3 * dive, -run.s + 3 * dive)
    cam.rotation.set(run.pitch * u - dive * 0.26, -run.yaw, this.roll - motion * run.vx * 0.002, 'YXZ')
    cam.fov = T.MathUtils.damp(
      cam.fov,
      fov + motion * (Math.min(run.speed, 12) * 0.32 + (run.boost ? 8 : 0)),
      9,
      dt,
    )
    cam.updateProjectionMatrix()
    this.flecks.visible = !reduced
    if (!reduced) {
      for (let i = 0; i < this.flecks.count; i++) {
        const t = time + i * 177.2
        dummy.position.set(
          31 - ((t * 3.2) % 62),
          Math.sin(t * 0.23) * 10 + 5,
          -run.s - 91 + ((run.s + t * 1.15) % 100),
        )
        dummy.rotation.set(t, t * 0.3, t * 1.2)
        dummy.scale.set(0.17, 0.046, 0.018)
        dummy.updateMatrix()
        this.flecks.setMatrixAt(i, dummy.matrix)
      }
      this.flecks.instanceMatrix.needsUpdate = true
    }
    this.trains.forEach(({ curve, train }, i) => {
      const t = (time * 0.025 + i * 0.36 + 0.12) % 1
      train.position.copy(curve.getPointAt(t))
      train.position.y += 2.46
      train.quaternion.setFromUnitVectors(v(0, 0, -1), curve.getTangentAt(t))
    })
    this.renderer.render(this.scene, cam)
  }
}
