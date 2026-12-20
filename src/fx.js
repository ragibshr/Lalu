import * as T from 'three'
// Particle bursts (dust, sparks, confetti, feathers, hay) drawn with one InstancedMesh,
// plus floating text pop-ups placed over 3D points.
const MAX = 500
const parts = []
let inst, cam
const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), sc = new T.Vector3(), col = new T.Color()

export function initFx(scene, camera) {
  cam = camera
  inst = new T.InstancedMesh(new T.DodecahedronGeometry(1), new T.MeshStandardMaterial({ flatShading: true, roughness: .8 }), MAX)
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
  inst.frustumCulled = false; inst.count = 0
  scene.add(inst)
}

// opts: colors[], n, speed, up, spread, grav, life, size, drag, flat (confetti flutter)
export function burst(p, o = {}) {
  const n = o.n ?? 12, colors = o.colors ?? [0xd9a066]
  for (let i = 0; i < n && parts.length < MAX; i++) {
    const a = Math.random() * Math.PI * 2, s = (o.speed ?? 4) * (.4 + Math.random() * .8)
    parts.push({
      p: new T.Vector3(p.x + (Math.random() - .5) * (o.spread ?? .4), p.y + Math.random() * (o.spreadY ?? .2), p.z + (Math.random() - .5) * (o.spread ?? .4)),
      v: new T.Vector3(Math.cos(a) * s + (o.vx ?? 0), (o.up ?? 4) * (.5 + Math.random() * .7), Math.sin(a) * s + (o.vz ?? 0)),
      r: new T.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      spin: (Math.random() - .5) * 14, life: (o.life ?? .8) * (.6 + Math.random() * .6), t: 0,
      size: (o.size ?? .12) * (.6 + Math.random() * .8), grav: o.grav ?? 14, drag: o.drag ?? 1.5,
      flat: !!o.flat, color: colors[i % colors.length], ground: o.ground ?? 0
    })
  }
}

export function updateFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const k = parts[i]
    k.t += dt
    if (k.t >= k.life) { parts.splice(i, 1); continue }
    k.v.y -= k.grav * dt * (k.flat ? .25 : 1)
    k.v.multiplyScalar(Math.exp(-k.drag * dt * (k.flat ? 2.5 : 1)))
    k.p.addScaledVector(k.v, dt)
    if (k.p.y < k.ground + k.size * .5) { k.p.y = k.ground + k.size * .5; k.v.y *= -.3; k.v.x *= .6; k.v.z *= .6 }
    k.r.x += k.spin * dt; k.r.y += k.spin * dt * .7
  }
  for (let i = 0; i < parts.length; i++) {
    const k = parts[i], f = 1 - Math.pow(k.t / k.life, 3)
    e.set(k.r.x, k.r.y, k.r.z); q.setFromEuler(e)
    sc.set(k.size * f, k.size * f * (k.flat ? .2 : 1), k.size * f)
    m4.compose(k.p, q, sc); inst.setMatrixAt(i, m4)
    inst.setColorAt(i, col.set(k.color))
  }
  inst.count = parts.length
  inst.instanceMatrix.needsUpdate = true
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true
}
export function clearFx() { parts.length = 0 }

// Floating text. world = Vector3 to follow, or null for screen centre.
const pops = []
const v3 = new T.Vector3()
export function popup(text, world, cls = '', life = .9) {
  const el = document.createElement('div')
  el.className = 'pop ' + cls; el.textContent = text
  document.getElementById('pops').append(el)
  pops.push({ el, world: world && world.clone(), t: 0, life })
}
export function updatePops(dt) {
  for (let i = pops.length - 1; i >= 0; i--) {
    const o = pops[i]
    o.t += dt
    const k = o.t / o.life
    if (k >= 1) { o.el.remove(); pops.splice(i, 1); continue }
    let x = innerWidth / 2, y = innerHeight * .38
    if (o.world) {
      v3.copy(o.world).project(cam)
      x = (v3.x + 1) / 2 * innerWidth; y = (1 - v3.y) / 2 * innerHeight
    }
    const pop = k < .15 ? .4 + k / .15 * .9 : 1.3 - Math.min(.3, (k - .15) * 2)
    o.el.style.transform = `translate(${x}px,${y - k * 70}px) translate(-50%,-50%) scale(${pop})`
    o.el.style.opacity = k > .7 ? (1 - k) / .3 : 1
  }
}
export function clearPops() { pops.forEach(o => o.el.remove()); pops.length = 0 }
