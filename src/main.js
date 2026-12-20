import * as T from 'three'
import { group, oval, clamp, lerp, bn } from './util.js'
import { makeLalu } from './lalu.js'
import { makePerson } from './people.js'
import { heads } from './haat.js'
import * as P from './props.js'
import * as A from './audio.js'
import { initFx, burst, updateFx, clearFx, popup, updatePops, clearPops } from './fx.js'
const { sin, cos, PI, abs, min, max, random } = Math
const $ = id => document.getElementById(id)

// ---------------- tuning (easy start, slowly harder) ----------------
const LANES = [-2.4, 0, 2.4]
const START_SPEED = 8.5, MAX_EXTRA = 12.5 // m/s; speed = START + EXTRA*(1-e^(-d/1500))
const OWNER_MAX = 13 // how far behind the owner starts to fall
const speedAt = d => START_SPEED + MAX_EXTRA * (1 - Math.exp(-d / 1500))
const hardness = d => clamp((d - 180) / 2000, 0, 1) // 0 = gentle, 1 = hardest
const hitCost = d => d < 350 ? 3.2 : d < 1000 ? 4.6 : 5.8

// ---------------- scene ----------------
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 200)
const r = new T.WebGLRenderer({ antialias: true })
document.body.prepend(r.domElement); r.setPixelRatio(min(devicePixelRatio, 1.6))
r.outputColorSpace = T.SRGBColorSpace
scene.background = new T.Color(0x8fd8f5); scene.fog = new T.Fog(0xcfeff2, 55, 125)
scene.add(new T.HemisphereLight(0xfff6ea, 0xd9b48a, 1.7))
const sun = new T.DirectionalLight(0xfff3dc, 2.2); sun.position.set(5, 9, 4); scene.add(sun)
let portrait = false
function size() {
  portrait = innerWidth < innerHeight
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight)
}
size(); addEventListener('resize', size)
initFx(scene, cam)

const ground = P.makeGround(scene), sky = P.makeSky(scene)
const haat = P.makeHaat(scene)

// Lalu
const rig = group(scene), L = makeLalu(rig)
L.bull.rotation.y = PI / 2 // model faces +x; the road runs toward -z
const BASE = .7
rig.scale.setScalar(BASE)
const shadow = oval(scene, 0x3a2a18, 0, .02, 0, 1.2, .01, 1.6); shadow.material.transparent = true; shadow.material.opacity = .3
const aura = new T.Mesh(new T.TorusGeometry(1.9, .08, 6, 40), new T.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff3300, transparent: true, opacity: .85 }))
aura.rotation.x = PI / 2; aura.position.y = 1.6; aura.visible = false; L.bull.add(aura)

// the owner who chases, plus a few spectators in the haat
const owner = makePerson(scene, 0)
const fans = [1, 2, 3, 4].map(i => makePerson(scene, i))
const fanSpots = [[-3.3, 7], [3.6, 15.5], [-3.4, 14.5], [1.9, 16]]

// ---------------- state ----------------
let state = 'title', stateT = 0, paused = false
let lane = 1, x = 0, y = 0, vy = 0, z = 12, speed = 0, slow = 1, timeScale = 1
let dist = 0, score = 0, grassN = 0, crates = 0, streak = 0, lastGrass = -9, combo = 1
let gap = 7, pagla = 0, ramT = 0, ramCd = 0, inv = 0, stumble = 0, squash = 0, dustT = 0, runT = 0
let nextRow = 0, nextGate = 0, nextChili = 0, rowNo = 0, shake = 0, jumpBuffer = 0, wasAir = false
let objs = [], debris = [], chunks = new Map(), hint = null
let best = 0, tutorialDone = false
try { best = +localStorage.getItem('lalu.best') || 0; tutorialDone = localStorage.getItem('lalu.tut') === '1' } catch {}
const isTouch = matchMedia('(pointer:coarse)').matches

// ---------------- spawning ----------------
function add(kind, laneIdx, zz, extra = {}) {
  const maker = { crate: P.makeCrate, hay: P.makeHay, van: P.makeVan, grass: P.makeGrass, chili: P.makeChili, puddle: P.makePuddle, chicken: P.makeChicken }[kind]
  const o = maker(), xx = extra.x ?? LANES[laneIdx]
  o.position.set(xx, extra.y ?? 0, zz); scene.add(o)
  const info = {
    crate: { h: 1.25, d: .75, w: .9 }, hay: { h: .95, d: .55, w: 1.05 }, van: { h: 2.4, d: 1.4, w: .9 },
    puddle: { h: 0, d: 1.2, w: 1.0 }, grass: { h: 0, d: .7, w: .9 }, chili: { h: 0, d: .7, w: .9 }, chicken: { h: 0, d: .4, w: .3 }
  }[kind]
  const ob = { kind, o, x: xx, z: zz, y: extra.y ?? 0, ...info, vz: extra.vz ?? 0, done: false, t: random() * 6, ...extra }
  if (kind === 'van') o.rotation.y = 0
  objs.push(ob); return ob
}
function grassLine(laneIdx, z0, n, arc = false) {
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) : 0
    add('grass', laneIdx, z0 - i * 2.4, { y: arc ? .9 + sin(k * PI) * 1.6 : .9 })
  }
}
function chickens(z0, n) {
  for (let i = 0; i < n; i++) add('chicken', 0, z0 - random() * 6, { x: (random() - .5) * 7.4, y: 0 })
}
// Scripted gentle opening: one new idea at a time, with a hint the first time.
const opening = [
  { at: 25, make: zz => grassLine(1, zz, 6) },
  { at: 60, make: zz => { add('crate', 1, zz); grassLine(0, zz + 4, 5) }, hint: isTouch ? '👆 বাঁয়ে / ডানে সোয়াইপ: লেন বদলাও' : '← → বা A D: লেন বদলাও' },
  { at: 100, make: zz => { for (let l = 0; l < 3; l++) add('hay', l, zz); grassLine(1, zz + 5, 5, true) }, hint: isTouch ? '👆 উপরে সোয়াইপ: লাফ দাও!' : '↑ বা Space: লাফ দাও!' },
  { at: 140, make: zz => { add('crate', 1, zz); add('crate', 0, zz); grassLine(2, zz + 3, 4) }, hint: isTouch ? '👇 নিচে সোয়াইপ বা গুঁতা বাটন: বাক্স ভাঙো!' : '↓ বা F: গুঁতা দিয়ে বাক্স ভাঙো!' },
  { at: 175, make: zz => { chickens(zz, 5); grassLine(1, zz + 4, 4) } },
  { at: 210, make: zz => { add('puddle', 1, zz); grassLine(0, zz + 3, 4); grassLine(2, zz + 3, 4) } },
  { at: 238, make: zz => { add('chili', 1, zz, { y: .9 }) }, hint: '🌶 ঝাল মরিচ খাও, লালু পাগলা হয়ে যাবে!' },
]
function proceduralRow(zz, d) {
  const h = hardness(d), pick = a => a[Math.floor(random() * a.length)]
  // after the gentle start, rows tend to block the lane Lalu is in, so standing still doesn't work
  const aim = d > 300 && random() < .5 + h * .3
  let free = Math.floor(random() * 3)
  if (aim && free === lane) free = (lane + (random() < .5 ? 1 : 2)) % 3
  const others = [0, 1, 2].filter(l => l !== free)
  if (aim && others[1] === lane) others.reverse()
  const roll = random()
  const jumpable = () => pick(['crate', 'hay', 'hay', 'crate'])
  const solid = () => d > 550 && random() < .25 + h * .4 ? 'van' : jumpable()
  if (roll < .12 * (1 - h) + .03) { chickens(zz, 3 + Math.floor(random() * 3)); grassLine(free, zz + 2, 4); return }
  if (roll < .2) { add('puddle', others[0], zz); grassLine(free, zz + 3, 5); return }
  if (d > 220 && roll < .3) { for (let l = 0; l < 3; l++) add('hay', l, zz); grassLine(free, zz + 5, 5, true); return }
  if (d < 420 || roll < .55 - h * .25) { // one obstacle
    add(jumpable(), others[0], zz); grassLine(pick([free, others[1]]), zz + 3, 4 + Math.floor(random() * 3)); return
  }
  if (d > 900 && roll < .72) { // van rolling toward you
    add('van', others[0], zz - 8, { vz: 3 + h * 5 }); add(jumpable(), others[1], zz); grassLine(free, zz + 3, 5); return
  }
  add(solid(), others[0], zz); add(d > 1400 && random() < .4 ? solid() : jumpable(), others[1], zz)
  grassLine(free, zz + 3, 5)
}
function spawnAhead() {
  while (nextRow > z - 115) {
    const d = -nextRow
    const scripted = opening[rowNo]
    if (scripted) {
      scripted.make(nextRow)
      if (scripted.hint && !tutorialDone) hint = hint ?? []
      if (scripted.hint && !tutorialDone) hint.push({ z: nextRow, text: scripted.hint, shown: false })
      rowNo++
      nextRow = opening[rowNo] ? -opening[rowNo].at : nextRow - 22
    } else {
      proceduralRow(nextRow, d)
      if (d > nextChili && pagla <= 0) { add('chili', Math.floor(random() * 3), nextRow - 10, { y: .9 }); nextChili = d + 320 + random() * 120 }
      nextRow -= lerp(24, 11, hardness(d)) + random() * 4
    }
  }
  while (nextGate > z - 115) {
    const m = -nextGate, g = P.makeGate(bn(m) + ' মিটার')
    g.position.set(0, 0, nextGate); scene.add(g)
    objs.push({ kind: 'gate', o: g, x: 0, z: nextGate, done: false, m })
    nextGate = m < 250 ? -250 : nextGate - 250
  }
  // roadside scenery, built from 12 shared templates
  const first = Math.max(0, Math.floor(-(z + 40) / P.CHUNK)), last = Math.floor(-(z - 140) / P.CHUNK)
  for (const [k, c] of chunks) if (k < first || k > last) { scene.remove(c); chunks.delete(k) }
  for (let i = first; i <= last; i++) if (!chunks.has(i)) {
    const c = new T.Group()
    for (const s of [-1, 1]) { const t = chunkTpl(s, (i * 7 + (s > 0 ? 3 : 0)) % 6).clone(); c.add(t) }
    c.position.z = -i * P.CHUNK; scene.add(c); chunks.set(i, c)
  }
}
const tplCache = new Map()
function chunkTpl(s, k) { const key = s + ':' + k; if (!tplCache.has(key)) tplCache.set(key, P.makeChunk(s, k)); return tplCache.get(key) }

// ---------------- actions ----------------
function setLane(dl) {
  if (state !== 'run' || paused) return
  const n = clamp(lane + dl, 0, 2)
  if (n === lane) { shake = .08; return }
  lane = n; A.play.whoosh()
  burst(new T.Vector3(x, .1, z + .5), { n: 5, colors: [0xd9a066, 0xc99257], speed: 2, up: 1.5, size: .14, life: .5 })
}
function jump() {
  if (state !== 'run' || paused) return
  if (y > .01) { jumpBuffer = .15; return }
  vy = 9.6; squash = -.35; A.play.boing()
  burst(new T.Vector3(x, .1, z), { n: 10, colors: [0xd9a066, 0xe6b779], speed: 3, up: 2, size: .16, life: .6 })
}
function ram() {
  if (state !== 'run' || paused || ramCd > 0) return
  ramT = .42; ramCd = .8; A.play.snort()
}
function smash(ob, big = false) {
  ob.done = true
  const parts = ob.o.children.length > 1 ? ob.o.children : (ob.o.children[0]?.children ?? [])
  const fling = (big ? 2 : 1)
  debris.push({
    o: ob.o, life: 1.6, parts: (ob.o.children.length ? ob.o.children : []).map(m => ({
      m, v: new T.Vector3((random() - .5) * 8 * fling, (3 + random() * 6) * fling, -(4 + random() * 6) * fling), spin: (random() - .5) * 16
    }))
  })
  const p = new T.Vector3(ob.x, 1, ob.z)
  if (ob.kind === 'hay') { burst(p, { n: 28, colors: [0xffd25a, 0xf8ac25, 0xffe58a], speed: 6, up: 6, size: .12, life: 1.2, flat: true, vz: -3 }); A.play.hay() }
  else { burst(p, { n: 22, colors: [0xe6974d, 0xb2612c, 0xf94319, 0x67af22], speed: 6, up: 6, size: .17, life: 1 }); A.play.crunch() }
  shake = max(shake, big ? .35 : .2)
}
function hit(ob) {
  if (inv > 0) return
  const cost = hitCost(dist)
  gap -= cost; inv = 1.3; stumble = .6; slow = .45; streak = 0; combo = 1
  A.play.hit(); shake = .5
  try { navigator.vibrate?.(120) } catch {}
  popup(['ধাম!', 'উফ!', 'আউচ!'][Math.floor(random() * 3)], new T.Vector3(x, 3, z - 1), 'bad')
  if (ob.kind === 'crate' || ob.kind === 'hay') smash(ob)
  else if (ob.kind === 'van') { ob.done = true; ob.bump = .5 }
  if (gap < 6) popup('মালিক কাছে চলে এসেছে!', null, 'warn', 1.2)
}
function eatGrass(ob) {
  ob.done = true; ob.o.visible = false
  streak = runT - lastGrass < 1.3 ? streak + 1 : 1; lastGrass = runT
  const c = 1 + min(4, Math.floor(streak / 6))
  if (c > combo) { combo = c; popup('কম্বো ×' + bn(c) + '!', null, 'combo'); A.play.combo(c * 2) }
  combo = c
  grassN++; score += 5 * combo
  A.play.pling(streak % 15)
  burst(new T.Vector3(ob.x, ob.y + .3, ob.z), { n: 8, colors: [0x6ccf3c, 0xb8f26a, 0xffe14d], speed: 3, up: 3, size: .1, life: .5, grav: 6 })
  popup('+' + bn(5 * combo), new T.Vector3(ob.x, ob.y + 1.2, ob.z), 'good', .6)
}
function eatChili(ob) {
  ob.done = true; ob.o.visible = false
  pagla = 6.5; gap = min(OWNER_MAX, gap + 3); A.play.chili(); A.play.moo(1.3)
  popup('🌶 পাগলা লালু! 🔥', null, 'combo', 1.4)
  burst(new T.Vector3(x, 1.5, z), { n: 30, colors: [0xff3b10, 0xffa000, 0xffe14d], speed: 6, up: 5, size: .15, life: .9 })
}
function chickenScare(ob) {
  ob.done = true; ob.flee = 1; ob.vx = (ob.x >= x ? 1 : -1) * (4 + random() * 3); ob.vy = 4 + random() * 2
  if (!chickenScare.t || runT - chickenScare.t > .5) { A.play.cluck(); popup('কক কক!', new T.Vector3(ob.x, 1.8, ob.z), 'fun', .7); chickenScare.t = runT }
  burst(new T.Vector3(ob.x, .5, ob.z), { n: 8, colors: [0xffffff, 0xf3ead6], speed: 2, up: 3, size: .1, life: 1.4, flat: true, grav: 3 })
  score += 2
}

// ---------------- reset / flow ----------------
function clearWorld() {
  for (const ob of objs) scene.remove(ob.o)
  for (const d of debris) scene.remove(d.o)
  objs = []; debris = []; clearFx(); clearPops()
}
function resetRun(fromIntro) {
  clearWorld()
  lane = 1; x = 0; y = 0; vy = 0; slow = 1; timeScale = 1; pagla = ramT = ramCd = inv = stumble = 0
  dist = score = grassN = crates = streak = 0; combo = 1; runT = 0; lastGrass = -9
  gap = fromIntro ? 6 : 8
  z = fromIntro ? 1 : 0; speed = fromIntro ? 7 : 4
  nextRow = -opening[0].at; rowNo = 0; nextGate = -100; nextChili = 330; hint = null
  spawnAhead()
}
function setState(s) {
  state = s; stateT = 0
  document.body.dataset.state = s
}
function startGame() {
  A.init(); A.play.start()
  $('title').hidden = true
  setState('intro'); introSetup()
}
function introSetup() {
  z = 12; x = 0; y = 0; speed = 0
  haat.rails.forEach(rl => { rl.o.position.set(0, rl.y, 9.3); rl.o.rotation.set(0, 0, 0); rl.v = null })
  owner.root.position.set(-2.3, 0, 13); owner.root.rotation.set(0, PI * .8, 0)
  clearWorld()
}
function beginRun(fromIntro) {
  resetRun(fromIntro); setState('run'); A.startMusic()
  popup('দৌড়াও লালু!', null, 'big', 1.3); A.play.moo()
}
function gameOver() {
  setState('over'); A.stopMusic(); A.play.caught()
  const total = Math.floor(score)
  const record = total > best
  if (record) { best = total; try { localStorage.setItem('lalu.best', best) } catch {} }
  try { localStorage.setItem('lalu.tut', '1') } catch {}
  tutorialDone = true
  $('o-score').textContent = bn(total)
  $('o-stats').textContent = `📏 ${bn(Math.floor(dist))} মি  ·  🌿 ${bn(grassN)}  ·  📦 ${bn(crates)}`
  $('o-best').textContent = record ? '🎉 নতুন রেকর্ড!' : 'সেরা: ' + bn(best)
  $('over').hidden = false
  if (record) for (let i = 0; i < 4; i++) setTimeout(() => burst(new T.Vector3(x + (random() - .5) * 4, 3, z - 4), { n: 40, colors: [0xff4f6d, 0xffd23c, 0x23b58a, 0x4f8bff], speed: 6, up: 7, size: .14, life: 2.2, flat: true, grav: 5 }), i * 250)
}
function togglePause(force) {
  if (state !== 'run') return
  paused = force ?? !paused
  $('pause').textContent = paused ? '▶' : '❚❚'
  $('paused').hidden = !paused
  if (paused) A.stopMusic(); else A.startMusic()
}

// ---------------- per-frame ----------------
const tmp = new T.Vector3()
function animateLalu(dt, mode) {
  runT += dt
  L.pose(runT * (mode === 2 ? speed / 5.4 : mode === 1 ? .7 : .34), mode)
  if (y > .01) { L.body.rotation.z = vy * .025; for (const { leg, lower, a } of L.legs) { leg.rotation.z = .4 * a; lower.rotation.z = -a * .98 } }
  const bend = ramT > 0 ? sin(PI * (1 - ramT / .42)) : 0
  if (bend) { L.head.rotation.z -= .9 * bend; L.body.rotation.z -= .14 * bend }
  if (stumble > 0) { L.body.rotation.x = sin(stumble * 30) * .15 * stumble; L.head.rotation.y = sin(stumble * 25) * .4 }
  else L.body.rotation.x = 0
  squash += (0 - squash) * min(1, dt * 10)
  rig.scale.set(BASE * (1 - squash * .4), BASE * (1 + squash), BASE * (1 - squash * .4))
  rig.position.set(x, y, z - (bend * .5))
  rig.rotation.z = (LANES[lane] - x) * -.12
  rig.visible = !(inv > 0 && Math.floor(inv * 12) % 2 === 1)
  shadow.position.set(x, .02, z); shadow.material.opacity = .3 - min(.2, y * .08)
  aura.visible = pagla > 0; aura.rotation.z += dt * 8; aura.scale.setScalar(1 + sin(runT * 20) * .06)
  for (const e of L.eyes) e.children[1].material.emissive.set(pagla > 0 ? 0xff1700 : 0)
}
function ownerRun(dt, grab) {
  // shown beside Lalu, closer than the real gap, and only when he is a danger
  const side = (x > 0 ? -1 : 1) * (portrait ? 1.15 : 1.7)
  owner.root.visible = gap < 8.5
  owner.root.position.set(lerp(owner.root.position.x, x + side, min(1, dt * 3)), 0, z + 1.2 + gap * .5)
  owner.root.rotation.set(0, PI, 0)
  owner.animate(dt * (speed + 2) * 1.1, grab)
}

function frame(rawDt) {
  const dt = min(.05, rawDt) * timeScale
  stateT += dt
  for (const h of heads) { h.rotation.x = .12 + .16 * sin(stateT * 1.8 + h.id); h.rotation.y = .16 * cos(stateT + h.id) }
  if (state === 'title') titleFrame(dt)
  else if (state === 'intro') introFrame(dt)
  else if (state === 'run') runFrame(dt)
  else if (state === 'caught' || state === 'over') caughtFrame(dt)
  updateFx(dt); updatePops(dt)
  // debris from smashed things
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i]; d.life -= dt
    for (const p of d.parts) {
      p.v.y -= 20 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.spin * dt; p.m.rotation.z += p.spin * dt * .7
      if (p.m.position.y < .15 && p.v.y < 0) { p.m.position.y = .15; p.v.y *= -.3; p.v.x *= .6; p.v.z *= .6 }
    }
    if (d.life <= 0) { scene.remove(d.o); debris.splice(i, 1) }
  }
  ground.position.z = Math.round(z / P.TILE) * P.TILE
  sky.position.z = z
  shake = max(0, shake - dt * 1.6)
}

function titleFrame(dt) {
  const a = stateT * .25
  L.pose(stateT * .34, 0); rig.position.set(0, 0, 12); rig.rotation.z = 0
  shadow.position.set(0, .02, 12)
  owner.root.position.set(-2.3, 0, 13); owner.root.rotation.set(0, PI * .85, 0); owner.animate(0)
  fans.forEach((f, i) => { f.root.position.set(fanSpots[i][0], 0, fanSpots[i][1]); f.root.rotation.y = fanSpots[i][0] > 0 ? -PI / 2 : PI / 2; f.animate(0) })
  cam.fov = portrait ? 70 : 55; cam.updateProjectionMatrix()
  const ang = sin(a) * .9; cam.position.set(sin(ang) * 6, 2.6, 12 - cos(ang) * 6)
  cam.lookAt(0, 1.3, 12)
}

// Intro timeline (seconds): snort → moo → smash the pen → run out of the haat → chase begins.
function introFrame(dt) {
  const t = stateT
  if (t < 1.6) {
    L.pose(t * .6, 0); L.head.rotation.y = sin(t * 14) * .25 * min(1, t)
    if (t > .4 && !introFrame.s1) { introFrame.s1 = 1; A.play.snort(); popup('!', new T.Vector3(0, 3.2, 11), 'big', .8); burst(new T.Vector3(0, 1.2, 10.6), { n: 10, colors: [0xffffff, 0xe8e8e8], speed: 1.5, up: 1, size: .18, life: .8, grav: -1 }) }
    if (t > 1 && !introFrame.s2) { introFrame.s2 = 1; A.play.moo(1.4); popup('হাম্বাআআ!', new T.Vector3(0, 3.4, 11), 'big', 1) }
    speed = 0
  } else {
    speed = min(10, speed + dt * 14)
    z -= speed * dt
    if (z < 9.9 && !introFrame.s3) {
      introFrame.s3 = 1; A.play.crunch(); A.play.thud(); shake = .5
      haat.rails.forEach(rl => rl.v = new T.Vector3((random() - .5) * 6, 6 + random() * 3, -8 - random() * 4))
      burst(new T.Vector3(0, 1, 9.3), { n: 30, colors: [0xd59441, 0xffd25a, 0x834221], speed: 6, up: 5, size: .15, life: 1.2 })
      popup('আরে আরে! থাম!', new T.Vector3(-2.3, 3.2, 13), 'fun', 1.2)
    }
    L.pose(t * speed / 5.4, speed > 4 ? 2 : 1)
  }
  haat.rails.forEach(rl => {
    if (!rl.v) return
    rl.v.y -= 20 * dt; rl.o.position.addScaledVector(rl.v, dt); rl.o.rotation.x += dt * 9; rl.o.rotation.y += dt * 5
    if (rl.o.position.y < .1) { rl.o.position.y = .1; rl.v.set(rl.v.x * .5, -rl.v.y * .3, rl.v.z * .5) }
  })
  // owner: falls down, then gets up to chase
  const op = owner.root
  if (introFrame.s3) {
    const k = t - 1.75
    if (k < .7) { op.rotation.x = -min(1, k * 4) * 1.2; op.position.y = 0 }
    else { op.rotation.x = lerp(op.rotation.x, 0, min(1, dt * 6)); op.rotation.y = lerp(op.rotation.y, PI, min(1, dt * 4)); if (k > 1.2) { op.position.z -= (speed - 1) * dt; owner.animate(dt * 9) } }
  }
  fans.forEach((f, i) => { f.root.position.y = introFrame.s3 ? abs(sin(t * 9 + i)) * .5 : 0; f.animate(introFrame.s3 ? dt * 10 : 0, !!introFrame.s3) })
  rig.position.set(0, 0, z); rig.rotation.z = 0; rig.scale.setScalar(BASE); shadow.position.set(0, .02, z)
  // camera swings from the front of Lalu to behind him
  const k = clamp((t - 1.6) / 1.8, 0, 1), e = k * k * (3 - 2 * k)
  const front = new T.Vector3(2.4, 2.1, 5.2), back = new T.Vector3(0, portrait ? 5.4 : 4.2, z + (portrait ? 8.8 : 7.2))
  cam.position.copy(front.lerp(back, e)); cam.position.y += (random() - .5) * shake * .5
  cam.fov = portrait ? 70 : 58; cam.updateProjectionMatrix()
  cam.lookAt(0, 1.3, lerp(11, z - 8, e))
  if (z < 1.2) { introFrame.s1 = introFrame.s2 = introFrame.s3 = 0; beginRun(true) }
}

function runFrame(dt) {
  dist = max(dist, -z)
  // speed: gentle at first, then faster; stumbles and pagla change it for a moment
  slow = min(1, slow + dt * .8)
  const target = speedAt(dist) * slow * (pagla > 0 ? 1.35 : 1)
  speed += (target - speed) * min(1, dt * 3)
  // first-time hints slow time near the obstacle they teach
  let tscale = 1
  if (hint) for (const h of hint) {
    const ahead = z - h.z
    if (!h.shown && ahead < 38) { h.shown = true; showHint(h.text) }
    if (ahead > 0 && ahead < 15) tscale = .5
  }
  timeScale += (tscale - timeScale) * min(1, rawDtGuess * 6)
  z -= speed * dt; score += speed * dt * .2
  x += (LANES[lane] - x) * min(1, dt * 13)
  vy -= 26 * dt; y += vy * dt
  if (y <= 0) { y = 0; if (wasAir) { squash = .3; A.play.land(); burst(new T.Vector3(x, .1, z), { n: 8, colors: [0xd9a066, 0xe6b779], speed: 2.5, up: 1.5, size: .15, life: .5 }) } vy = 0 }
  wasAir = y > .05
  if (jumpBuffer > 0) { jumpBuffer -= dt; if (y === 0) { jumpBuffer = 0; jump() } }
  pagla = max(0, pagla - dt); ramT = max(0, ramT - dt); ramCd = max(0, ramCd - dt); inv = max(0, inv - dt); stumble = max(0, stumble - dt)
  if (pagla > 0 && pagla < 1.5 && Math.floor(pagla * 4) !== Math.floor((pagla + dt) * 4)) A.play.pling(0)
  // owner falls behind while you run cleanly
  gap = min(OWNER_MAX, gap + dt * (pagla > 0 ? 2.5 : .6))
  // dust and fire trails
  dustT -= dt
  if (dustT <= 0 && y === 0) { dustT = .07; burst(new T.Vector3(x, .1, z + .9), { n: 2, colors: [0xf0cf9a, 0xe6bf86], speed: .8, up: 1.2, size: .08, life: .35, vz: speed * .2 }) }
  if (pagla > 0) burst(new T.Vector3(x + (random() - .5) * 1.2, 1 + random() * 1.2, z + .6), { n: 3, colors: [0xff3b10, 0xffa000, 0xffe14d], speed: 1.5, up: 2.5, size: .09, life: .4, grav: -5, vz: speed * .6, spread: .8 })
  animateLalu(dt, 2)
  ownerRun(dt, gap < 3)

  // objects
  const front = z - 1.4, rear = z + .9
  for (const ob of objs) {
    if (ob.kind === 'van' && ob.vz && !ob.done) { ob.z += ob.vz * dt; ob.o.position.z = ob.z }
    if (ob.kind === 'grass' || ob.kind === 'chili') { ob.t += dt; ob.o.rotation.y = ob.t * 2.5; ob.o.position.y = ob.y + sin(ob.t * 3) * .12 }
    if (ob.kind === 'chicken') animateChicken(ob, dt)
    if (ob.bump) { ob.bump -= dt; ob.o.rotation.z = sin(ob.bump * 40) * .08 * ob.bump }
    if (ob.done) continue
    if (ob.kind === 'gate') { if (z < ob.z) passGate(ob); continue }
    if (ob.kind === 'chicken') { if (abs(ob.z - z) < 7 && abs(ob.x - x) < 3) chickenScare(ob); continue }
    const lanesMeet = abs(ob.x - x) < ob.w + .45
    if (!lanesMeet) continue
    if (ob.kind === 'crate' && ramT > 0 && ob.z < rear && ob.z > z - 4.3) { smash(ob); crates++; score += 10; popup('চুরমার! +১০', new T.Vector3(ob.x, 2.4, ob.z), 'good'); continue }
    const overlap = ob.z + ob.d > front && ob.z - ob.d < rear
    if (!overlap) continue
    if (ob.kind === 'grass') { if (abs((ob.y) - (y + .9)) < 1.2) eatGrass(ob); continue }
    if (ob.kind === 'chili') { if (abs(ob.y - (y + .9)) < 1.3) eatChili(ob); continue }
    if (ob.kind === 'puddle') { if (y < .2) { ob.done = true; A.play.splash(); slow = min(slow, .8); popup('ছপাৎ!', new T.Vector3(x, 2.2, z - 1), 'fun', .7); burst(new T.Vector3(x, .2, z - .5), { n: 24, colors: [0x6b4a2e, 0x5d88a0, 0x8a6a4a], speed: 5, up: 5, size: .13, life: .8 }) } continue }
    if (y > ob.h - .15) { if (!ob.cleared) { ob.cleared = true; if (ob.kind === 'hay' || ob.kind === 'crate') score += 3 } continue }
    if (pagla > 0) {
      if (ob.kind === 'van') { ob.done = true; flingVan(ob) } else { smash(ob, true); if (ob.kind === 'crate') crates++ }
      score += 15; popup('ধুম! +১৫', new T.Vector3(ob.x, 2.6, ob.z), 'good'); continue
    }
    hit(ob)
  }
  // drop things far behind
  objs = objs.filter(ob => { if (ob.z > z + 14 && !ob.flying) { scene.remove(ob.o); return false } return true })
  spawnAhead()
  updateHud()
  if (gap <= .8) { setState('caught'); popup('ধরা পড়েছ!', null, 'big bad', 1.5); A.play.thud() }

  // camera
  const back = portrait ? 8.8 : 7.2, up = portrait ? 5.4 : 4.2
  const cx = lerp(cam.position.x, x * .55, min(1, dt * 5))
  cam.position.set(cx + (random() - .5) * shake * .6, up + y * .3 + (random() - .5) * shake * .6, z + back)
  const fov = (portrait ? 70 : 58) + (speed - START_SPEED) * .5 + (pagla > 0 ? 6 : 0)
  cam.fov += (fov - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix()
  cam.lookAt(cx * .8, 1.3 + y * .3, z - 8)
}
let rawDtGuess = 1 / 60

function animateChicken(ob, dt) {
  ob.t += dt
  const b = ob.o.children[0]
  if (!ob.flee) { b.rotation.x = max(0, sin(ob.t * 5)) * .5; return }
  ob.vy -= 9 * dt; ob.x += ob.vx * dt; ob.o.position.x = ob.x; ob.o.position.y = max(0, ob.o.position.y + ob.vy * dt)
  ob.o.rotation.y = ob.vx > 0 ? -PI / 2 : PI / 2
  for (const w of ob.o.userData.wings ?? []) w.rotation.z = sin(ob.t * 40) * .9
}
function flingVan(ob) {
  ob.flying = true
  const v = new T.Vector3((ob.x >= x ? 1 : -1) * 9, 9, -6), spin = (random() - .5) * 8
  debris.push({ o: ob.o, life: 1.8, parts: [{ m: ob.o, v, spin }] })
  objs = objs.filter(o => o !== ob)
  A.play.crunch(); A.play.thud(); shake = .45
  burst(new T.Vector3(ob.x, 1, ob.z), { n: 20, colors: [0x2d8a3a, 0xff4f6d, 0xffd23c], speed: 7, up: 6, size: .2, life: 1 })
}
function passGate(ob) {
  ob.done = true; score += 25
  A.play.fanfare(); popup(bn(ob.m) + ' মিটার! সাবাশ লালু 🎉', null, 'combo', 1.5)
  for (const s of [-1, 1]) burst(new T.Vector3(s * 4.5, 5, ob.z), { n: 35, colors: [0xff4f6d, 0xffd23c, 0x23b58a, 0x4f8bff, 0xffffff], speed: 5, up: 4, size: .13, life: 2.2, flat: true, grav: 5, vz: -speed * .5 })
}
function caughtFrame(dt) {
  speed = max(0, speed - dt * 25); z -= speed * dt
  L.pose(stateT, speed > 1 ? 1 : 0); rig.position.set(x, 0, z); rig.visible = true; shadow.position.set(x, .02, z)
  owner.root.visible = true; $('hint').hidden = true
  const op = owner.root
  op.position.z = lerp(op.position.z, z + 1.6, min(1, dt * 5)); op.position.x = lerp(op.position.x, x - .6, min(1, dt * 5))
  owner.animate(0, true)
  cam.position.lerp(new T.Vector3(x + (x > 0 ? -5 : 5), 2.6, z - 3.5), min(1, dt * 2)); cam.lookAt(x, 2.6, z + .8)
  if (state === 'caught' && stateT > 1.4) gameOver()
}

// ---------------- HUD ----------------
let hintT = 0
function showHint(text) { $('hint').textContent = text; $('hint').hidden = false; hintT = 3.2 }
function updateHud() {
  $('score').textContent = bn(Math.floor(score))
  $('meta').textContent = `📏 ${bn(Math.floor(dist))} মি · 🌿 ${bn(grassN)}`
  const k = clamp(1 - gap / OWNER_MAX, 0, 1)
  $('owner').style.left = (k * 82) + '%'
  $('chase').classList.toggle('near', gap < 5)
  document.body.style.setProperty('--danger', clamp((6 - gap) / 5, 0, 1).toFixed(2))
  document.body.style.setProperty('--lines', pagla > 0 ? 1 : clamp((speed - 13) / 8, 0, .7).toFixed(2))
  $('ram').classList.toggle('wait', ramCd > 0)
  $('combo').textContent = combo > 1 ? '×' + bn(combo) : ''
  $('pagla').hidden = !(pagla > 0); if (pagla > 0) $('pagla').textContent = '🔥 পাগলা ' + bn(Math.ceil(pagla))
}

// ---------------- input ----------------
addEventListener('keydown', e => {
  if (e.repeat) return
  const k = e.code
  if (state === 'title' && (k === 'Enter' || k === 'Space')) { e.preventDefault(); startGame(); return }
  if (state === 'intro' && (k === 'Enter' || k === 'Space')) { skipIntro(); return }
  if (state === 'over' && (k === 'Enter' || k === 'Space')) { e.preventDefault(); again(); return }
  if (k === 'Escape' || k === 'KeyP') togglePause()
  if (paused) return
  if (k === 'ArrowLeft' || k === 'KeyA') setLane(-1)
  if (k === 'ArrowRight' || k === 'KeyD') setLane(1)
  if (k === 'ArrowUp' || k === 'KeyW' || k === 'Space') { e.preventDefault(); jump() }
  if (k === 'ArrowDown' || k === 'KeyS' || k === 'KeyF') ram()
})
let sw = null
r.domElement.addEventListener('pointerdown', e => { sw = { x: e.clientX, y: e.clientY, id: e.pointerId, used: false }; if (state === 'intro') skipIntro() })
addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id || sw.used) return
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y, th = 28
  if (abs(dx) > th && abs(dx) > abs(dy)) { setLane(dx > 0 ? 1 : -1); sw.used = true }
  else if (abs(dy) > th) { dy < 0 ? jump() : ram(); sw.used = true }
})
addEventListener('pointerup', () => sw = null)
$('play').onclick = startGame
$('again').onclick = () => again()
$('jumpBtn').onpointerdown = e => { e.preventDefault(); jump() }
$('ram').onpointerdown = e => { e.preventDefault(); ram() }
$('pause').onclick = () => togglePause()
$('resume').onclick = () => togglePause(false)
$('mute').onclick = () => { A.init(); $('mute').textContent = A.toggleMute() ? '🔇' : '🔊' }
$('mute').textContent = A.isMuted() ? '🔇' : '🔊'
document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true) })
function skipIntro() { if (state === 'intro' && stateT > .3) { introFrame.s1 = introFrame.s2 = introFrame.s3 = 0; haat.rails.forEach(rl => rl.o.visible = false); beginRun(true) } }
function again() { $('over').hidden = true; A.init(); beginRun(false) }
$('best').textContent = best ? 'সেরা স্কোর: ' + bn(best) : ''
$('keys').hidden = isTouch
setState('title')

// ---------------- loop ----------------
let prev = performance.now()
function loop(now) {
  const raw = (now - prev) / 1000; prev = now; rawDtGuess = min(.05, raw)
  if (!paused) frame(raw)
  if (hintT > 0 && (hintT -= raw) <= 0) $('hint').hidden = true
  r.render(scene, cam)
  requestAnimationFrame(loop)
}
// test hook: #test stops the automatic loop so frames can be stepped by hand
window.lalu = { frame: dt => { rawDtGuess = dt; frame(dt) }, render: () => r.render(scene, cam), start: startGame, skip: skipIntro, setLane, jump, ram, get objs() { return objs }, cheat(o) { if (o.gap != null) gap = o.gap; if (o.pagla != null) pagla = o.pagla; if (o.d != null) { z = -o.d; dist = o.d } }, get s() { return { cam: cam.position.toArray().map(v => +v.toFixed(1)), rig: rig.position.toArray().map(v => +v.toFixed(1)), rv: rig.visible, state, z, dist, speed, gap, score, lane, y, objs: objs.length, pagla } } }
if (location.hash !== '#test') requestAnimationFrame(loop)
