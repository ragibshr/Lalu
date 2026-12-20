import * as T from 'three'
import { group, oval, clamp, lerp, bn } from './util.js'
import { makeLalu } from './lalu.js'
import { makePerson } from './people.js'
import * as D from './dhaka.js'
import { makers } from './props.js'
import * as A from './audio.js'
import { say, stopVoice } from './voice.js'
import { topScores, submitScore } from './leaderboard.js'
import { newspaperImage, shareImage } from './share.js'
import { cow } from './haat.js'
import { initFx, burst, updateFx, clearFx, popup, updatePops, clearPops } from './fx.js'
const { sin, cos, PI, abs, min, max, random } = Math
const $ = id => document.getElementById(id)
const pick = a => a[Math.floor(random() * a.length)]

// ---------------- tuning (easy start, slowly harder) ----------------
const LANES = [-2.4, 0, 2.4]
const START_SPEED = 8.5, MAX_EXTRA = 12.5 // m/s; speed = START + EXTRA*(1-e^(-d/1500))
const OWNER_MAX = 13 // how far behind the owner can fall
const speedAt = d => START_SPEED + MAX_EXTRA * (1 - Math.exp(-d / 1500))
const hardness = d => clamp((d - 180) / 2000, 0, 1) // 0 = gentle, 1 = hardest
const hitCost = d => d < 350 ? 3.2 : d < 1000 ? 4.6 : 5.8
// The run passes through four areas; each has its own scenery, obstacles and sky colour.
// The run follows a real route (street names and order from OpenStreetMap, via OSRM):
// Mohammadpur lanes → turn right onto the Beribadh embankment along the Turag → Gabtoli cattle haat
// → Aminbazar bridge → Dhaka-Aricha highway (N5) toward Savar.
const BIOMES = [
  { name: 'galli', from: 0, sky: 0xf0d8b0 }, { name: 'ghat', from: 600, sky: 0xd2dde2 }, { name: 'haat', from: 1200, sky: 0xf2cf9a },
  { name: 'bridge', from: 1700, sky: 0xcfe3ea }, { name: 'highway', from: 1800, sky: 0xc7e4f0 }
]
const TURN = { at: 600, dir: 1, text: 'বেড়িবাঁধ সড়ক' } // real "end of road, turn right" from Mohammadpur onto the embankment
const biomeAt = d => BIOMES.filter(b => d >= b.from).pop()
// signposts over the road: [metres, place]
const PLACES = [[100, 'রাজিয়া সুলতানা রোড', 'মোহাম্মদপুর'], [250, 'মোহাম্মদী রোড', 'মোহাম্মদপুর'], [420, 'মেইন রোড', 'চন্দ্রিমা কাঁচাবাজার'],
  [640, 'বেড়িবাঁধ সড়ক', 'তুরাগ নদীর পাড়'], [950, 'বেড়িবাঁধ সড়ক', 'BGB মার্কেট'], [1200, 'গাবতলী গরুর হাট', 'মিরপুর রোড'], [1450, 'গাবতলী বাস টার্মিনাল', 'মিরপুর রোড'],
  [1700, 'আমিনবাজার ব্রিজ', 'তুরাগ নদী'], [1800, 'ঢাকা-আরিচা মহাসড়ক', 'N5 • সাভার ১৫ কিমি'], [2300, 'হেমায়েতপুর', 'সাভার ১০ কিমি'],
  [2800, 'ব্যাংক টাউন', 'সাভার ৫ কিমি'], [3300, 'সাভার', 'নবীনগর ৮ কিমি'], [3800, 'নবীনগর', 'মানিকগঞ্জ ৩৫ কিমি'], [4500, 'মানিকগঞ্জের পথে', 'লালুর গ্রাম আর বেশি দূরে না!']]
const placeAfter = m => { const i = PLACES.findIndex(p => p[0] > m); return i < 0 ? [m + 500, 'গ্রামের পথে', 'লালুর গ্রাম'] : PLACES[i] }

// ---------------- scene ----------------
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 220)
const r = new T.WebGLRenderer({ antialias: true })
document.body.prepend(r.domElement); r.setPixelRatio(min(devicePixelRatio, 1.6))
r.outputColorSpace = T.SRGBColorSpace
scene.background = new T.Color(0xf0d8b0); scene.fog = new T.Fog(0xf0d8b0, 40, 120) // warm hazy Dhaka afternoon
scene.add(new T.HemisphereLight(0xfff0d8, 0x8a6a50, 1.75))
const sun = new T.DirectionalLight(0xffd8a0, 2.1); sun.position.set(6, 10, 3); scene.add(sun)
let portrait = false
function size() {
  portrait = innerWidth < innerHeight
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight)
}
size(); addEventListener('resize', size)
initFx(scene, cam)

const skies = Object.fromEntries(BIOMES.map(b => [b.name, D.makeSky(scene, b.name)]))
let biome = BIOMES[0]
const skyCol = new T.Color(BIOMES[0].sky)
const home = D.makeHome(scene)

// Lalu
const rig = group(scene), L = makeLalu(rig)
L.bull.rotation.y = PI / 2 // model faces +x; the galli runs toward -z
const BASE = .7
rig.scale.setScalar(BASE)
// a flower garland for the new Kurbani cow
for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; oval(L.body, [0xff3b3b, 0xffd93b, 0xff8a1f][i % 3], 1.0, .17 + sin(a) * .78, cos(a) * .78, .11, .11, .11) }
const shadow = oval(scene, 0x2a2018, 0, .02, 0, 1.2, .01, 1.6); shadow.material.transparent = true; shadow.material.opacity = .3
const aura = new T.Mesh(new T.TorusGeometry(1.9, .08, 6, 40), new T.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff3300, transparent: true, opacity: .85 }))
aura.rotation.x = PI / 2; aura.position.y = 1.6; aura.visible = false; L.bull.add(aura)

// the owner and two para boys who chase; neighbours filming at the gate
const owner = makePerson(scene, 0, { cap: true })
const boys = [makePerson(scene, 2), makePerson(scene, 6)]
const fans = [[1, { phone: true }], [4, { cap: true }], [3, { phone: true }], [5, { stick: true }]].map(([i, o]) => makePerson(scene, i, o))
const fanSpots = [[-3.3, 7], [3.4, 6.5], [-3.4, 14.5], [3.2, 13.5]]

// people who stand in the road (pooled so they are built only once)
const pools = { streamer: [], reporter: [], fan: [], hawker: [], dalal: [], porter: [], band: [] }
const PEOPLE = ['streamer', 'reporter', 'hawker', 'dalal', 'porter', 'band']
function person(kind) {
  const free = pools[kind].find(p => !p.used)
  if (free) { free.used = true; free.root.visible = true; return free }
  let p
  if (kind === 'streamer') p = makePerson(scene, 1 + pools.streamer.length % 7, { stick: true })
  else if (kind === 'reporter') {
    const a = makePerson(scene, 3, { mic: true }), b = makePerson(scene, 7, { camera: true })
    const g = new T.Group(); scene.add(g); g.add(a.root); g.add(b.root); a.root.position.x = -.45; b.root.position.x = .5
    p = { root: g, parts: [a, b], animate: (s, grab) => { a.animate(s, grab); b.animate(s, grab) } }
  } else if (kind === 'band') { // বরযাত্রীর ব্যান্ড পার্টি
    const g = new T.Group(); scene.add(g)
    const ms = [{ drum: true }, { horn: true }, { horn: true }].map((o, j) => { const m = makePerson(scene, 4, { ...o, band: true, shirt: 0xc21f2e }); g.add(m.root); m.root.position.set((j - 1) * .55, 0, j % 2 * .4); return m })
    p = { root: g, parts: ms, animate: (s, grab) => ms.forEach(m => m.animate(s, grab)) }
  } else if (kind === 'hawker') p = makePerson(scene, 5, { tin: true })
  else if (kind === 'dalal') p = makePerson(scene, 7, { cap: true, book: true })
  else if (kind === 'porter') p = makePerson(scene, 2 + pools.porter.length % 3, { sack: true, shirt: 0xd8342c })
  else p = makePerson(scene, pools.fan.length % 8, pick([{ phone: true }, { cap: true }, {}, { phone: true }]))
  p.used = true; pools[kind].push(p); return p
}
function release(ob) { if (ob.person) { ob.person.used = false; ob.person.root.visible = false; ob.person.root.rotation.set(0, 0, 0); ob.person.root.position.y = 0 } }

// ---------------- state ----------------
let state = 'title', stateT = 0, paused = false
let lane = 1, x = 0, y = 0, vy = 0, z = 12, speed = 0, slow = 1, timeScale = 1
let dist = 0, score = 0, leavesN = 0, smashed = 0, streak = 0, lastLeaf = -9, combo = 1, area = 'বাড়ির গেট', mooT = 3
let gap = 7, pagla = 0, ramT = 0, ramCd = 0, inv = 0, stumble = 0, squash = 0, dustT = 0, runT = 0, shoutT = 3
let nextRow = 0, nextGate = 0, nextChili = 0, rowNo = 0, shake = 0, jumpBuffer = 0, wasAir = false
let objs = [], debris = [], chunks = new Map(), hint = null, turnObj = null, turnSwipe = 0, camYaw = 0
let best = 0, tutorialDone = false
let myName = ''
try { myName = localStorage.getItem('lalu.name') || ''; best = +localStorage.getItem('lalu.best2') || 0; tutorialDone = localStorage.getItem('lalu.tut2') === '1' } catch {}
const isTouch = matchMedia('(pointer:coarse)').matches

// ---------------- spawning ----------------
// h: height you must clear, d: half depth, w: half width, ram: a headbutt breaks it, soft: a person
const INFO = {
  fuchka: { h: 1.35, d: .6, w: .85, ram: true }, bench: { h: .75, d: .35, w: 1.0, ram: true }, dig: { h: 1.0, d: .4, w: 1.05 },
  rickshaw: { h: 9, d: 1.4, w: .75 }, cng: { h: 9, d: 1.3, w: .8 }, police: { h: 9, d: 1.8, w: 1.0 },
  puddle: { h: 0, d: 1.2, w: 1.0 }, leaves: { h: 0, d: .7, w: .9 }, chili: { h: 0, d: .7, w: .9 }, crow: { h: 0, d: .4, w: .3 },
  streamer: { h: 9, d: .35, w: .45, soft: true }, reporter: { h: 9, d: .4, w: .85, soft: true },
  hawker: { h: 9, d: .35, w: .45, soft: true }, dalal: { h: 9, d: .35, w: .45, soft: true }, porter: { h: 9, d: .35, w: .45, soft: true }, band: { h: 9, d: .6, w: .9, soft: true },
  garbage: { h: 9, d: 1.2, w: .85 }, legun: { h: 9, d: 1.4, w: .85 }, bus: { h: 9, d: 4.1, w: 1.1 }, truck: { h: 9, d: 3.5, w: 1.15 }, cowx: { h: 9, d: 1.5, w: .7 },
  hay: { h: 1.0, d: .55, w: 1.0 }, sacks: { h: 1.0, d: .5, w: 1.0, ram: true }, goat: { h: .85, d: .4, w: .35 }
}
// what each area throws at Lalu
const POOL = {
  galli: { jump: ['fuchka', 'bench', 'fuchka', 'dig'], solid: ['rickshaw', 'cng', 'garbage'], moving: ['rickshaw', 'cng', 'legun'], soft: ['streamer', 'reporter', 'hawker', 'band'], critter: 'crow' },
  bridge: { jump: ['dig', 'sacks'], solid: ['legun', 'cng'], moving: ['bus', 'cng', 'legun'], soft: ['reporter', 'streamer'], critter: 'crow' },
  haat: { jump: ['hay', 'bench', 'hay', 'fuchka'], solid: ['cowx', 'cowx', 'rickshaw'], moving: ['legun', 'rickshaw'], soft: ['dalal', 'dalal', 'streamer', 'reporter'], critter: 'goat' },
  ghat: { jump: ['sacks', 'bench', 'sacks', 'dig'], solid: ['legun', 'rickshaw', 'garbage'], moving: ['rickshaw', 'legun'], soft: ['porter', 'porter', 'streamer', 'hawker'], critter: 'crow' },
  highway: { jump: ['dig', 'hay', 'sacks'], solid: ['truck', 'legun', 'cng'], moving: ['bus', 'truck', 'cng', 'legun'], soft: ['band', 'reporter'], critter: 'goat' }
}
let cowTpl = null
makers.cowx = () => { if (!cowTpl) { cowTpl = new T.Group(); cow(cowTpl, 0, 0, 0x2a2522, .9); cowTpl.children.forEach(c => c.rotation.y = 0) } return cowTpl.clone() }
function add(kind, laneIdx, zz, extra = {}) {
  let o, personObj = null
  if (PEOPLE.includes(kind)) { personObj = person(kind); o = personObj.root }
  else { o = makers[kind](); scene.add(o) }
  const xx = extra.x ?? LANES[laneIdx]
  o.position.set(xx, extra.y ?? 0, zz)
  const ob = { kind, o, x: xx, z: zz, y: extra.y ?? 0, ...INFO[kind], vz: 0, done: false, t: random() * 6, person: personObj, ...extra }
  objs.push(ob); return ob
}
function leafLine(laneIdx, z0, n, arc = false) {
  for (let i = 0; i < n; i++) {
    const k = n > 1 ? i / (n - 1) : 0
    add('leaves', laneIdx, z0 - i * 2.4, { y: arc ? .9 + sin(k * PI) * 1.6 : .9 })
  }
}
function crows(z0, n) { for (let i = 0; i < n; i++) add('crow', 0, z0 - random() * 6, { x: (random() - .5) * 7.4 }) }
// a herd of goats crossing the road; they start walking when Lalu gets close
function goats(z0, n) { const s = random() < .5 ? -1 : 1; for (let i = 0; i < n; i++) add('goat', 0, z0 - i * .9, { x: s * (4.4 + i * .9), dir: -s }) }
function fanAt(zz) { // a neighbour on the roadside who reacts as Lalu passes
  const s = random() < .5 ? -1 : 1, p = person('fan')
  p.root.position.set(s * 3.95, 0, zz); p.root.rotation.y = s > 0 ? -PI / 2 : PI / 2
  objs.push({ kind: 'fan', o: p.root, person: p, x: s * 3.95, z: zz, done: false, t: random() * 5, s })
}
// Scripted gentle opening: one new idea at a time, with a hint the first time.
const opening = [
  { at: 25, make: zz => leafLine(1, zz, 6) },
  { at: 60, make: zz => { add('fuchka', 1, zz); leafLine(0, zz + 4, 5); fanAt(zz + 6) }, hint: isTouch ? '👆 বাঁয়ে / ডানে সোয়াইপ: লেন বদলাও' : '← → বা A D: লেন বদলাও' },
  { at: 100, make: zz => { for (let l = 0; l < 3; l++) add('dig', l, zz); leafLine(1, zz + 5, 5, true) }, hint: isTouch ? '👆 উপরে সোয়াইপ: খোঁড়াখুঁড়ি টপকাও!' : '↑ বা Space: খোঁড়াখুঁড়ি টপকাও!' },
  { at: 140, make: zz => { add('fuchka', 1, zz); add('bench', 0, zz); leafLine(2, zz + 3, 4) }, hint: isTouch ? '👇 নিচে সোয়াইপ বা গুঁতা: ফুচকার গাড়ি ভাঙো!' : '↓ বা F: গুঁতা দিয়ে ফুচকার গাড়ি ভাঙো!' },
  { at: 175, make: zz => { crows(zz, 6); leafLine(1, zz + 4, 4); fanAt(zz) } },
  { at: 210, make: zz => { add('streamer', 0, zz); leafLine(1, zz + 4, 5) }, hint: '📱 লাইভওয়ালার পাশ দিয়ে গেলে ভিউ বাড়ে!' },
  { at: 245, make: zz => { add('chili', 1, zz, { y: .9 }); fanAt(zz + 3) }, hint: '🌶 কাঁচা মরিচ খাও, লালু পাগলা হয়ে যাবে!' },
]
function proceduralRow(zz, d) {
  if (abs(d - TURN.at - 5) < 14) { leafLine(1, zz, 5); return } // keep the corner clear
  const h = hardness(d), P = POOL[biomeAt(d).name]
  // after the gentle start, rows tend to block the lane Lalu is in, so standing still doesn't work
  const aim = d > 300 && random() < .5 + h * .3
  let free = Math.floor(random() * 3)
  if (aim && free === lane) free = (lane + (random() < .5 ? 1 : 2)) % 3
  const others = [0, 1, 2].filter(l => l !== free)
  if (aim && others[1] === lane) others.reverse()
  const roll = random()
  const jumpable = () => pick(P.jump)
  const solid = () => d > 500 && random() < .25 + h * .4 ? pick(P.solid) : jumpable()
  if (random() < .35) fanAt(zz + random() * 6)
  if (roll < .1 * (1 - h) + .04) { P.critter === 'goat' ? goats(zz, 4 + Math.floor(random() * 3)) : crows(zz, 4 + Math.floor(random() * 3)); leafLine(free, zz + 2, 4); return }
  if (roll < .16) { add('puddle', others[0], zz); leafLine(free, zz + 3, 5); return }
  if (roll < .28) { const k = pick(P.soft); add(k, others[0], zz, k === 'band' || k === 'porter' ? { vz: 1.2 } : {}); leafLine(free, zz + 3, 4); return }
  if (d > 220 && roll < .36) { const k = P.jump.includes('dig') ? 'dig' : 'hay'; for (let l = 0; l < 3; l++) add(k, l, zz); leafLine(free, zz + 5, 5, true); return }
  if (d < 420 || roll < .58 - h * .25) { // one obstacle
    add(jumpable(), others[0], zz); leafLine(pick([free, others[1]]), zz + 3, 4 + Math.floor(random() * 3)); return
  }
  if (d > 800 && roll < .76) { // something driving toward you
    const k = d > 1100 && random() < .25 + h * .3 ? 'police' : pick(P.moving)
    const v = { police: 6 + h * 4, bus: 5 + h * 4, truck: 4 + h * 4, cng: 4 + h * 3, legun: 3.5 + h * 3, rickshaw: 2 + h * 2 }[k]
    add(k, others[0], zz - 10, { vz: v })
    add(jumpable(), others[1], zz); leafLine(free, zz + 3, 5); return
  }
  add(solid(), others[0], zz); add(d > 1400 && random() < .4 ? solid() : jumpable(), others[1], zz)
  leafLine(free, zz + 3, 5)
}
function spawnAhead() {
  while (nextRow > z - 115) {
    const d = -nextRow
    const scripted = opening[rowNo]
    if (scripted) {
      scripted.make(nextRow)
      if (scripted.hint && !tutorialDone) (hint ??= []).push({ z: nextRow, text: scripted.hint, shown: false })
      rowNo++
      nextRow = opening[rowNo] ? -opening[rowNo].at : nextRow - 22
    } else {
      proceduralRow(nextRow, d)
      if (d > nextChili && pagla <= 0) { add('chili', Math.floor(random() * 3), nextRow - 10, { y: .9 }); nextChili = d + 320 + random() * 120 }
      nextRow -= lerp(24, 11, hardness(d)) + random() * 4
    }
  }
  if (!turnObj && -TURN.at > z - 115) {
    const j = D.makeJunction(TURN.text, TURN.dir); j.position.set(0, 0, -TURN.at - 5); scene.add(j)
    turnObj = { kind: 'turn', o: j, x: 0, z: -TURN.at - 5, done: false }; objs.push(turnObj)
  }
  while (nextGate > z - 115) {
    const m = -nextGate, [, name, sub] = placeAfter(m - 1)
    const g = D.makeRoadSign(name, sub)
    g.position.set(0, 0, nextGate); scene.add(g)
    objs.push({ kind: 'gate', o: g, x: 0, z: nextGate, done: false, m, area: name })
    nextGate = -placeAfter(m)[0]
  }
  spawnChunks()
}
// buildings on both sides, built from 12 shared templates
function spawnChunks() {
  const first = Math.max(0, Math.floor(-(z + 40) / D.CHUNK)), last = Math.floor(-(z - 150) / D.CHUNK)
  for (const [k, c] of chunks) if (k < first || k > last) { scene.remove(c); chunks.delete(k) }
  for (let i = first; i <= last; i++) if (!chunks.has(i)) {
    const c = new T.Group()
    const b = i * D.CHUNK === TURN.at ? 'corner' : biomeAt(i * D.CHUNK).name
    for (const s of [-1, 1]) c.add(chunkTpl(b, s, (i * 7 + (s > 0 ? 3 : 0)) % 6).clone())
    c.position.z = -i * D.CHUNK; scene.add(c); chunks.set(i, c)
  }
}
const tplCache = new Map()
function chunkTpl(b, s, k) { const key = b + s + ':' + k; if (!tplCache.has(key)) tplCache.set(key, D.makeChunk(b, s, k)); return tplCache.get(key) }

// ---------------- actions ----------------
function setLane(dl) {
  if (state !== 'run' || paused) return
  turnSwipe = dl
  const n = clamp(lane + dl, 0, 2)
  if (n === lane) { shake = .08; return }
  lane = n; A.play.whoosh()
  burst(new T.Vector3(x, .1, z + .5), { n: 5, colors: [0xbdb3a6, 0x9d948a], speed: 2, up: 1.5, size: .12, life: .5 })
}
function jump() {
  if (state !== 'run' || paused) return
  if (y > .01) { jumpBuffer = .15; return }
  vy = 9.6; squash = -.35; A.play.boing()
  burst(new T.Vector3(x, .1, z), { n: 10, colors: [0xbdb3a6, 0xd6cdbf], speed: 3, up: 2, size: .14, life: .6 })
}
function ram() {
  if (state !== 'run' || paused || ramCd > 0) return
  ramT = .42; ramCd = .8; A.play.snort()
}
// views shown like a Facebook counter: ৯৫০, ১.২K, ৩.৪M
const views = v => v >= 1e6 ? bn((v / 1e6).toFixed(1)) + 'M' : v >= 1000 ? bn((v / 1000).toFixed(1)) + 'K' : bn(Math.floor(v))
function reactions(p, n = 5) { // Facebook-style reactions float up
  for (let i = 0; i < n; i++) setTimeout(() => popup(pick(['👍', '❤️', '😂', '😮', '😂', '❤️']), new T.Vector3(p.x + (random() - .5) * 1.5, 2.6 + random(), p.z), 'react', 1.1), i * 90)
}
function smash(ob, big = false) {
  ob.done = true
  debris.push({
    o: ob.o, life: 1.6, parts: ob.o.children.map(m => ({
      m, v: new T.Vector3((random() - .5) * 8 * (big ? 2 : 1), (3 + random() * 6) * (big ? 1.6 : 1), -(4 + random() * 6)), spin: (random() - .5) * 16
    }))
  })
  const p = new T.Vector3(ob.x, 1, ob.z)
  if (ob.kind === 'fuchka') {
    burst(p, { n: 26, colors: [0xe9c27a, 0xf3d79a, 0xbfe6ff], speed: 6, up: 7, size: .14, life: 1.1 })
    popup(pick(['আমার ফুচকা!!', 'হায় হায় ফুচকা!', 'টক পানি গেল!']), new T.Vector3(ob.x, 3, ob.z), 'fun', 1); say('fuchka', { pitch: 1.2 })
  } else if (ob.kind === 'bench') {
    burst(p, { n: 20, colors: [0xfaf5ea, 0x9b5b2a, 0x7a4a26], speed: 5, up: 6, size: .12, life: 1 })
    popup(pick(['চা পড়ে গেল!', 'আমার কাপ!']), new T.Vector3(ob.x, 2.6, ob.z), 'fun', .9); say('cha')
  } else if (ob.kind === 'sacks') {
    burst(p, { n: 34, colors: [0xffffff, 0xf3ead6, 0xc9a66b], speed: 6, up: 6, size: .07, life: 1.2 })
    popup('চাল ছড়িয়ে গেল!', new T.Vector3(ob.x, 2.6, ob.z), 'fun', .9)
  } else if (ob.kind === 'hay') {
    burst(p, { n: 28, colors: [0xffd25a, 0xf8ac25, 0xffe58a], speed: 6, up: 6, size: .12, life: 1.2, flat: true })
  } else burst(p, { n: 20, colors: [0xffffff, 0xe8302e, 0x7a5a3a], speed: 6, up: 6, size: .15, life: 1 })
  A.play.crunch()
  shake = max(shake, big ? .35 : .2)
}
function knock(ob) { ob.done = true; ob.fall = 1; ob.fallDir = ob.x >= x ? 1 : -1 } // people topple aside
function hit(ob) {
  if (inv > 0) return
  const cost = hitCost(dist) * (ob.soft ? .6 : 1)
  gap -= cost; inv = 1.3; stumble = .6; slow = .45; streak = 0; combo = 1
  A.play.hit(); shake = .5
  try { navigator.vibrate?.(120) } catch {}
  popup(pick(['ধাম!', 'উফ!', 'আউচ!', 'ধুর!']), new T.Vector3(x, 3, z - 1), 'bad')
  if (ob.ram || ob.kind === 'dig') smash(ob)
  else if (ob.soft) { knock(ob); popup({ reporter: 'ক্যামেরা গেল!', streamer: 'আমার লাইভ!!', hawker: 'আমার ঝালমুড়ি!', dalal: 'আরে ভাই!', porter: 'আমার বস্তা!', band: 'বিয়ের বাজনা থামল!' }[ob.kind], new T.Vector3(ob.x, 3, ob.z), 'fun') }
  else if (ob.kind === 'goat') { ob.done = true; ob.flee = 1; popup('ম্যা ম্যা!', new T.Vector3(ob.x, 2, ob.z), 'fun') }
  else { ob.done = true; ob.bump = .5; if (ob.kind === 'rickshaw') A.play.bell(); else if (ob.kind !== 'cowx') A.play.horn(); popup(ob.kind === 'police' ? 'থামো!' : ob.kind === 'cowx' ? 'হাম্বা? 🐄' : 'ওই মিয়া!', new T.Vector3(ob.x, 3, ob.z), 'fun'); say(ob.kind === 'police' ? 'police' : 'oimia', { pitch: .9 }) }
  if (gap < 6) { popup('মালিক কাছে চলে এসেছে!', null, 'warn', 1.2); A.play.shout() }
}
function eatLeaves(ob) {
  ob.done = true; ob.o.visible = false
  streak = runT - lastLeaf < 1.3 ? streak + 1 : 1; lastLeaf = runT
  const c = 1 + min(4, Math.floor(streak / 6))
  if (c > combo) { popup('কম্বো ×' + bn(c) + '!', null, 'combo'); A.play.combo(c * 2) }
  combo = c
  leavesN++; score += 5 * combo
  A.play.pling(streak % 15)
  burst(new T.Vector3(ob.x, ob.y + .3, ob.z), { n: 8, colors: [0x3fae4a, 0x8fdc5a, 0xffe14d], speed: 3, up: 3, size: .1, life: .5, grav: 6 })
  popup('+' + bn(5 * combo), new T.Vector3(ob.x, ob.y + 1.2, ob.z), 'good', .6)
}
function eatChili(ob) {
  ob.done = true; ob.o.visible = false
  pagla = 6.5; gap = min(OWNER_MAX, gap + 3); A.play.chili(); A.play.moo(1.3); say('pagla', { force: true })
  popup('🌶 পাগলা লালু! 🔥', null, 'combo', 1.4)
  burst(new T.Vector3(x, 1.5, z), { n: 30, colors: [0xff3b10, 0xffa000, 0xffe14d], speed: 6, up: 5, size: .15, life: .9 })
}
function crowScare(ob) {
  ob.done = true; ob.flee = 1; ob.vx = (ob.x >= x ? 1 : -1) * (3 + random() * 3); ob.vy = 5 + random() * 2
  if (!crowScare.t || runT - crowScare.t > .5) { A.play.cluck(); popup('কা কা!', new T.Vector3(ob.x, 1.8, ob.z), 'fun', .7); crowScare.t = runT }
  burst(new T.Vector3(ob.x, .5, ob.z), { n: 5, colors: [0x1b1b1f, 0x55565c], speed: 2, up: 3, size: .08, life: 1.4, flat: true, grav: 3 })
  score += 2
}
function passLive(ob) { // passed close to someone filming: views jump
  ob.passed = true
  if (!['streamer', 'reporter'].includes(ob.kind)) { // other people just shout something
    const k = { hawker: 'hawker', dalal: 'dalal', porter: 'oimia', band: null }[ob.kind]
    popup({ hawker: 'ঝালমুড়ি! ঝালমুড়ি!', dalal: 'ভাই, গরু বেচবেন?', porter: 'সরেন! সরেন!', band: '🎺 পুঁ পুঁ পুঁ!' }[ob.kind], new T.Vector3(ob.x, 3.2, ob.z), 'shout', 1)
    if (k) say(k); else A.play.fanfare()
    score += 10; return
  }
  const big = ob.kind === 'reporter', n = big ? 60 : 30
  score += n
  popup(big ? '📺 টিভিতে লালু! +' + bn(n) : '📱 লাইভে লালু! +' + bn(n), new T.Vector3(ob.x, 3.2, ob.z), 'good', .9)
  reactions(ob, big ? 8 : 5); A.play.like(); if (big) A.play.shutter()
  say(big ? 'reporter' : 'live', { pitch: 1.25, rate: 1.15 })
}

// ---------------- reset / flow ----------------
function clearWorld() {
  for (const ob of objs) { release(ob); if (!ob.person) scene.remove(ob.o) }
  for (const d of debris) scene.remove(d.o)
  objs = []; debris = []; clearFx(); clearPops()
}
function resetRun(fromIntro) {
  clearWorld()
  lane = 1; x = 0; y = 0; vy = 0; slow = 1; timeScale = 1; pagla = ramT = ramCd = inv = stumble = 0
  dist = score = leavesN = smashed = streak = 0; area = 'বাড়ির গেট'; biome = BIOMES[0]; skyCol.set(biome.sky); for (const k in skies) skies[k].visible = k === 'galli'; combo = 1; runT = 0; lastLeaf = -9; shoutT = 2
  gap = fromIntro ? 6 : 8
  z = fromIntro ? 1 : 0; speed = fromIntro ? 7 : 4
  nextRow = -opening[0].at; rowNo = 0; nextGate = -100; nextChili = 330; hint = null; turnObj = null; turnSwipe = 0
  spawnAhead()
}
function setState(s) { state = s; stateT = 0; document.body.dataset.state = s }
function startGame() {
  A.init(); A.play.start()
  $('title').hidden = true
  setState('intro'); introSetup()
}
function introSetup() {
  z = 12; x = 0; y = 0; speed = 0
  spawnChunks()
  home.rails.forEach(rl => { rl.o.visible = true; rl.o.position.set(0, rl.y, 9.3); rl.o.rotation.set(0, 0, 0); rl.v = null })
  owner.root.position.set(-2.3, 0, 13); owner.root.rotation.set(0, PI * .8, 0)
  clearWorld()
}
function beginRun(fromIntro) {
  resetRun(fromIntro); setState('run'); A.startMusic()
  popup('লালু পালাচ্ছে!', null, 'big', 1.3); A.play.moo()
}
function headline() {
  const where = area
  const lines = [
    `${where} পর্যন্ত কোরবানির গরুর ${bn(Math.floor(dist))} মিটার দৌড়!`,
    `${bn(smashed)} দোকান লণ্ডভণ্ড করে ${where} পর্যন্ত লালু`,
    `ঈদের আগে ${where}-এ ভাইরাল লালু, ভিউ ${views(score)}`,
  ]
  return dist < 150 ? 'বাড়ির গেট থেকে বেরিয়েই ধরা খেল লালু!' : lines[Math.floor(dist) % 3]
}
function gameOver() {
  setState('over'); A.stopMusic(); A.play.caught()
  const total = Math.floor(score)
  const record = total > best
  if (record) { best = total; try { localStorage.setItem('lalu.best2', best) } catch {} }
  try { localStorage.setItem('lalu.tut2', '1') } catch {}
  tutorialDone = true
  $('o-head').textContent = headline()
  $('o-score').textContent = '👁 ' + views(total) + ' ভিউ'
  $('o-stats').textContent = `📏 ${bn(Math.floor(dist))} মিটার · 🌿 ${bn(leavesN)} পাতা · 💥 ${bn(smashed)} দোকান`
  $('o-best').textContent = record ? '🎉 নতুন রেকর্ড!' : 'সেরা: ' + views(best) + ' ভিউ'
  $('over').hidden = false
  last = { head: $('o-head').textContent, views: views(total), stats: $('o-stats').textContent, area, total, dist: Math.floor(dist) }
  $('o-name').value = myName; $('o-submit').disabled = false; $('o-submit').textContent = '🏆 লিডারবোর্ডে তোলো'
  loadBoard('o-board')
  if (record) for (let i = 0; i < 4; i++) setTimeout(() => burst(new T.Vector3(x + (random() - .5) * 4, 3, z - 4), { n: 40, colors: [0xff4f6d, 0xffd23c, 0x23b58a, 0x4f8bff], speed: 6, up: 7, size: .14, life: 2.2, flat: true, grav: 5 }), i * 250)
}
let last = null
async function loadBoard(id) {
  const el = $(id); el.textContent = 'লোড হচ্ছে…'
  try {
    const rows = await topScores(10)
    el.replaceChildren(...(rows.length ? rows : [{ name: 'এখনো কেউ নেই — তুমিই প্রথম হও!', score: '' }]).map((r, i) => {
      const li = document.createElement('li')
      li.textContent = r.score === '' ? r.name : `${bn(i + 1)}. ${r.name} — ${views(r.score)} ভিউ${r.area ? ' · ' + r.area : ''}`
      return li
    }))
  } catch { el.textContent = 'লিডারবোর্ড এখানে খোলে না — ওয়েবসাইটে খেললে দেখা যাবে' }
}
$('o-submit').onclick = async () => {
  const name = $('o-name').value.trim()
  if (!name || !last) { $('o-name').focus(); return }
  myName = name; try { localStorage.setItem('lalu.name', name) } catch {}
  $('o-submit').disabled = true; $('o-submit').textContent = 'পাঠানো হচ্ছে…'
  try { await submitScore(name, last.total, last.dist, last.area); $('o-submit').textContent = '✅ উঠে গেছে!'; loadBoard('o-board') }
  catch { $('o-submit').textContent = 'হলো না, আবার চেষ্টা করো'; $('o-submit').disabled = false }
}
$('o-share').onclick = async () => {
  if (!last) return
  const text = `${last.head} — 👁 ${last.views} ভিউ! তুমি কত দূর যেতে পারো? #লালু_পালাচ্ছে`
  const res = await shareImage(newspaperImage(last), text, location.protocol.startsWith('http') && !location.hostname.endsWith('claude.ai') ? location.href.split('#')[0] : '')
  if (res === 'copied') popup('লেখাটা কপি হয়েছে, যেকোনো জায়গায় পেস্ট করো', null, 'fun', 1.6)
}
$('boardBtn').onclick = () => { $('lbScreen').hidden = false; loadBoard('t-board') }
$('boardClose').onclick = () => $('lbScreen').hidden = true
function togglePause(force) {
  if (state !== 'run') return
  paused = force ?? !paused
  $('pause').textContent = paused ? '▶' : '❚❚'
  $('paused').hidden = !paused
  if (paused) A.stopMusic(); else A.startMusic()
}

// ---------------- per-frame ----------------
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
function chasers(dt, grab) {
  // shown beside Lalu, closer than the real gap, and only when they are a danger
  const side = (x > 0 ? -1 : 1) * (portrait ? 1.2 : 2.0)
  owner.root.visible = gap < 8.5
  owner.root.position.set(lerp(owner.root.position.x, x + side, min(1, dt * 3)), 0, z + 1.0 + gap * .36)
  owner.root.rotation.set(0, PI, 0)
  owner.animate(dt * (speed + 2) * 1.1, grab)
  boys.forEach((b, i) => {
    b.root.visible = gap < 7
    b.root.position.set(lerp(b.root.position.x, x - side * (i ? .3 : 1.3), min(1, dt * 2)), 0, z + 2.2 + gap * .4 + i * 1.1)
    b.root.rotation.set(0, PI, 0); b.animate(dt * (speed + 2) * 1.15, true)
  })
  shoutT -= dt
  if (gap < 7 && shoutT <= 0) {
    shoutT = 2.2 + random() * 1.5
    const k = random() < .6 ? 'dhor' : 'tham'
    popup(k === 'dhor' ? pick(['ধর! ধর!', 'আটকাও আটকাও!', 'গরু পালাইছে!']) : pick(['লালু থাম!', 'ওই গরু!']), owner.root.position.clone().setY(3), 'shout', 1)
    say(k, { pitch: .85 })
  }
}

function frame(rawDt) {
  const dt = min(.05, rawDt) * timeScale
  stateT += dt
  if (state === 'title') titleFrame(dt)
  else if (state === 'intro') introFrame(dt)
  else if (state === 'run') runFrame(dt)
  else if (state === 'caught' || state === 'over') caughtFrame(dt)
  updateFx(dt); updatePops(dt)
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i]; d.life -= dt
    for (const p of d.parts) {
      p.v.y -= 20 * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.spin * dt; p.m.rotation.z += p.spin * dt * .7
      if (p.m.position.y < .15 && p.v.y < 0) { p.m.position.y = .15; p.v.y *= -.3; p.v.x *= .6; p.v.z *= .6 }
    }
    if (d.life <= 0) { scene.remove(d.o); debris.splice(i, 1) }
  }
  for (const k in skies) skies[k].position.z = z
  shake = max(0, shake - dt * 1.6)
}

function filming(f) { for (const l of f.limbs) if (l.s === 1) l.arm.rotation.x = -1.4 }
function titleFrame(dt) {
  const ang = sin(stateT * .25) * .9
  L.pose(stateT * .34, 0); rig.position.set(0, 0, 12); rig.rotation.z = 0
  shadow.position.set(0, .02, 12)
  owner.root.position.set(-2.3, 0, 13); owner.root.rotation.set(0, PI * .85, 0); owner.animate(0)
  boys.forEach(b => b.root.visible = false)
  fans.forEach((f, i) => { f.root.position.set(fanSpots[i][0], 0, fanSpots[i][1]); f.root.rotation.y = fanSpots[i][0] > 0 ? -PI / 2 : PI / 2; f.animate(0); filming(f) })
  cam.fov = portrait ? 70 : 55; cam.updateProjectionMatrix()
  cam.position.set(sin(ang) * 5.5, 2.6, 12 - cos(ang) * 5.5)
  cam.lookAt(0, 1.3, 12)
}

// Intro (seconds): owner shows off → snort → moo → smash the bamboo pen → run out past the neighbours → chase.
const intro = {}
function introFrame(dt) {
  const t = stateT
  if (t < 1.6) {
    L.pose(t * .6, 0); L.head.rotation.y = sin(t * 14) * .25 * min(1, t)
    if (t > .1 && !intro.s0) { intro.s0 = 1; popup('দেখো আমার কোরবানির গরু!', new T.Vector3(-2.3, 3.2, 13), 'fun', 1.3); say('show', { pitch: .9, force: true }) }
    if (t > .5 && !intro.s1) { intro.s1 = 1; A.play.snort(); popup('!', new T.Vector3(0, 3.2, 11), 'big', .8); burst(new T.Vector3(0, 1.2, 10.6), { n: 10, colors: [0xffffff, 0xe8e8e8], speed: 1.5, up: 1, size: .18, life: .8, grav: -1 }) }
    if (t > 1 && !intro.s2) { intro.s2 = 1; A.play.moo(1.4); popup('হাম্বাআআ!', new T.Vector3(0, 3.4, 11), 'big', 1) }
    speed = 0
  } else {
    speed = min(10, speed + dt * 14)
    z -= speed * dt
    if (z < 9.9 && !intro.s3) {
      intro.s3 = 1; A.play.crunch(); A.play.thud(); shake = .5
      home.rails.forEach(rl => rl.v = new T.Vector3((random() - .5) * 6, 6 + random() * 3, -8 - random() * 4))
      burst(new T.Vector3(0, 1, 9.3), { n: 30, colors: [0xd59441, 0xffd25a, 0x834221], speed: 6, up: 5, size: .15, life: 1.2 })
      popup('আরে আরে! থাম!', new T.Vector3(-2.3, 3.2, 13), 'fun', 1.2); say('escape', { force: true })
    }
    L.pose(t * speed / 5.4, speed > 4 ? 2 : 1)
  }
  home.rails.forEach(rl => {
    if (!rl.v) return
    rl.v.y -= 20 * dt; rl.o.position.addScaledVector(rl.v, dt); rl.o.rotation.x += dt * 9; rl.o.rotation.y += dt * 5
    if (rl.o.position.y < .1) { rl.o.position.y = .1; rl.v.set(rl.v.x * .5, -rl.v.y * .3, rl.v.z * .5) }
  })
  const op = owner.root
  if (intro.s3) {
    const k = t - 1.75
    if (k < .7) { op.rotation.x = -min(1, k * 4) * 1.2; op.position.y = 0 }
    else { op.rotation.x = lerp(op.rotation.x, 0, min(1, dt * 6)); op.rotation.y = lerp(op.rotation.y, PI, min(1, dt * 4)); if (k > 1.2) { op.position.z -= (speed - 1) * dt; owner.animate(dt * 9) } }
  }
  fans.forEach((f, i) => { f.root.position.y = intro.s3 ? abs(sin(t * 9 + i)) * .5 : 0; f.animate(intro.s3 ? dt * 10 : 0); filming(f) })
  if (intro.s3 && !intro.s4 && t > 2.4) { intro.s4 = 1; popup('ভিডিও কর! ভিডিও কর!', new T.Vector3(3.4, 3, 6.5), 'shout', 1.2); say('video', { pitch: 1.3 }) }
  rig.position.set(0, 0, z); rig.rotation.z = 0; rig.scale.setScalar(BASE); shadow.position.set(0, .02, z)
  const k = clamp((t - 1.6) / 1.8, 0, 1), e = k * k * (3 - 2 * k)
  const front = new T.Vector3(2.4, 2.1, 5.2), back = new T.Vector3(0, portrait ? 5.4 : 4.2, z + (portrait ? 8.8 : 7.2))
  cam.position.copy(front.lerp(back, e)); cam.position.y += (random() - .5) * shake * .5
  cam.fov = portrait ? 70 : 58; cam.updateProjectionMatrix()
  cam.lookAt(0, 1.3, lerp(11, z - 8, e))
  if (z < 1.2) { for (const key in intro) delete intro[key]; beginRun(true) }
}

function runFrame(dt) {
  dist = max(dist, -z)
  const nb = biomeAt(dist + 60) // switch sky a little ahead, while the new area comes into view
  if (nb !== biome) { biome = nb; for (const k in skies) skies[k].visible = k === biome.name }
  skyCol.lerp(new T.Color(biome.sky), min(1, dt * .8)); scene.background.copy(skyCol); scene.fog.color.copy(skyCol)
  if (biomeAt(dist).name === 'haat' && (mooT -= dt) < 0) { mooT = 3 + random() * 4; A.play.moo(.6 + random() * .5) }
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
  if (y <= 0) { y = 0; if (wasAir) { squash = .3; A.play.land(); burst(new T.Vector3(x, .1, z), { n: 8, colors: [0xbdb3a6, 0xd6cdbf], speed: 2.5, up: 1.5, size: .13, life: .5 }) } vy = 0 }
  wasAir = y > .05
  if (jumpBuffer > 0) { jumpBuffer -= dt; if (y === 0) { jumpBuffer = 0; jump() } }
  pagla = max(0, pagla - dt); ramT = max(0, ramT - dt); ramCd = max(0, ramCd - dt); inv = max(0, inv - dt); stumble = max(0, stumble - dt)
  gap = min(OWNER_MAX, gap + dt * (pagla > 0 ? 2.5 : .6))
  dustT -= dt
  if (dustT <= 0 && y === 0) { dustT = .07; burst(new T.Vector3(x, .1, z + .9), { n: 2, colors: [0xd6cdbf, 0xc4baa9], speed: .8, up: 1.2, size: .08, life: .35, vz: speed * .2 }) }
  if (pagla > 0) burst(new T.Vector3(x + (random() - .5) * 1.2, 1 + random() * 1.2, z + .6), { n: 3, colors: [0xff3b10, 0xffa000, 0xffe14d], speed: 1.5, up: 2.5, size: .09, life: .4, grav: -5, vz: speed * .6, spread: .8 })
  animateLalu(dt, 2)
  chasers(dt, gap < 3)

  const front = z - 1.4, rear = z + .9, flash = Math.floor(runT * 6) % 2
  for (const ob of objs) {
    if (ob.vz && !ob.done) { ob.z += ob.vz * dt; ob.o.position.z = ob.z }
    if (ob.kind === 'leaves' || ob.kind === 'chili') { ob.t += dt; ob.o.rotation.y = ob.t * 2.5; ob.o.position.y = ob.y + sin(ob.t * 3) * .12 }
    if (ob.kind === 'crow') animateBird(ob, dt)
    if (ob.kind === 'goat') animateGoat(ob, dt)
    if (ob.kind === 'police') { const [r1, b1] = ob.o.userData.lights; r1.material.emissive.set(flash ? 0xff0000 : 0); b1.material.emissive.set(flash ? 0 : 0x0033ff) }
    if (ob.person) animatePerson(ob, dt)
    if (ob.bump) { ob.bump = max(0, ob.bump - dt); ob.o.rotation.z = sin(ob.bump * 40) * .08 * ob.bump }
    if (ob.fall) { ob.fall = max(0, ob.fall - dt * 2); ob.o.rotation.z = -ob.fallDir * (1 - ob.fall) * 1.3; ob.o.position.x = ob.x + ob.fallDir * (1 - ob.fall) * .8 }
    // warn about traffic coming toward you
    if (ob.vz && !ob.soft && !ob.warned && z - ob.z < 45) {
      ob.warned = true
      if (ob.kind === 'police') { A.play.siren(); popup('🚨 পুলিশ আসছে!', null, 'warn', 1.2); say('police') } else if (ob.kind === 'rickshaw') A.play.bell(); else { A.play.horn(); if (ob.kind === 'bus') { popup('🚌 গাবতলী! আরিচা!', null, 'warn', 1); say('bus', { rate: 1.25 }) } }
    }
    if (ob.done) continue
    if (ob.kind === 'gate') { if (z < ob.z) passGate(ob); continue }
    if (ob.kind === 'turn') {
      const ahead = z - ob.z
      if (ahead < 34 && !ob.asked) { ob.asked = true; turnSwipe = 0; showHint((TURN.dir > 0 ? '👉 ডানে মোড়! ' : '👈 বাঁয়ে মোড়! ') + TURN.text); A.play.bell() }
      if (ahead < 0) {
        ob.done = true
        if (turnSwipe === TURN.dir) { score += 20; popup('সাবাশ! ঢাকার রাস্তা চেনো! +২০', null, 'combo', 1.4); A.play.fanfare() }
        else popup('➡️ ' + TURN.text, null, 'fun', 1.2)
        camYaw = TURN.dir * .9; A.play.whoosh(); $('hint').hidden = true
      }
      continue
    }
    if (ob.kind === 'crow') { if (abs(ob.z - z) < 7 && abs(ob.x - x) < 3) crowScare(ob); continue }
    if (ob.kind === 'fan') { if (abs(ob.z - z) < 6) { ob.done = true; ob.cheer = 1.2; if (random() < .6) popup(pick(['ভাইরে ভাই!', 'গরু পালাইছে!', 'ভিডিও কর!', 'কার গরু রে?', 'সাবধান!', 'হাহাহা!']), new T.Vector3(ob.x, 3, ob.z), 'shout', .9) } continue }
    if (ob.soft && !ob.passed && ob.z > z && abs(ob.x - x) < 3.4 && abs(ob.x - x) > ob.w + .45) passLive(ob)
    if (ob.kind === 'goat' && !ob.walk && z - ob.z < 30) ob.walk = 1
    const lanesMeet = abs(ob.x - x) < ob.w + .45
    if (!lanesMeet) continue
    if (ob.ram && ramT > 0 && ob.z < rear && ob.z > z - 4.3) { smash(ob); smashed++; score += 10; popup('চুরমার! +১০', new T.Vector3(ob.x, 2.4, ob.z), 'good'); continue }
    const overlap = ob.z + ob.d > front && ob.z - ob.d < rear
    if (!overlap) continue
    if (ob.kind === 'leaves') { if (abs(ob.y - (y + .9)) < 1.2) eatLeaves(ob); continue }
    if (ob.kind === 'chili') { if (abs(ob.y - (y + .9)) < 1.3) eatChili(ob); continue }
    if (ob.kind === 'puddle') { if (y < .2) { ob.done = true; A.play.splash(); slow = min(slow, .8); popup('ছপাৎ!', new T.Vector3(x, 2.2, z - 1), 'fun', .7); burst(new T.Vector3(x, .2, z - .5), { n: 24, colors: [0x5c5349, 0x6a8796, 0x7a6f62], speed: 5, up: 5, size: .13, life: .8 }) } continue }
    if (y > ob.h - .15) { if (!ob.cleared) { ob.cleared = true; score += 3 } continue }
    if (pagla > 0) {
      if (ob.ram || ob.kind === 'dig') { smash(ob, true); smashed++ }
      else if (ob.soft) { knock(ob); popup('সরেন সরেন!', new T.Vector3(ob.x, 3, ob.z), 'fun') }
      else flingVehicle(ob)
      score += 15; popup('ধুম! +১৫', new T.Vector3(ob.x, 2.6, ob.z), 'good'); continue
    }
    hit(ob)
  }
  objs = objs.filter(ob => { if (ob.z > z + 14 && !ob.flying) { release(ob); if (!ob.person) scene.remove(ob.o); return false } return true })
  spawnAhead()
  updateHud()
  if (gap <= .8) { setState('caught'); popup('ধরা পড়েছ!', null, 'big bad', 1.5); A.play.thud(); A.play.shout(); say('caught', { force: true, pitch: .85 }) }

  const back = portrait ? 8.8 : 7.2, up = portrait ? 5.4 : 4.2
  const cx = lerp(cam.position.x, x * .55, min(1, dt * 5))
  cam.position.set(cx + (random() - .5) * shake * .6, up + y * .3 + (random() - .5) * shake * .6, z + back)
  const fov = (portrait ? 70 : 58) + (speed - START_SPEED) * .5 + (pagla > 0 ? 6 : 0)
  cam.fov += (fov - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix()
  camYaw *= Math.exp(-dt * 2.2)
  cam.lookAt(cx * .8 + camYaw * 9, 1.3 + y * .3, z - 8)
}
let rawDtGuess = 1 / 60

function animateBird(ob, dt) {
  ob.t += dt
  const b = ob.o.children[0]
  if (!ob.flee) { b.rotation.x = max(0, sin(ob.t * 5)) * .5; return }
  ob.vy -= 3 * dt; ob.x += ob.vx * dt; ob.o.position.x = ob.x; ob.o.position.y = max(0, ob.o.position.y + ob.vy * dt)
  ob.o.rotation.y = ob.vx > 0 ? -PI / 2 : PI / 2
  for (const w of ob.o.userData.wings ?? []) w.rotation.z = sin(ob.t * 40) * .9
}
function animateGoat(ob, dt) {
  ob.t += dt
  const legs = ob.o.userData.legs ?? []
  if (ob.flee) { ob.x += (ob.x >= x ? 1 : -1) * 5 * dt; ob.o.position.x = ob.x; ob.o.position.y = abs(sin(ob.t * 12)) * .3 }
  else if (ob.walk && abs(ob.x) < 5.5) { ob.x += ob.dir * 2.4 * dt; ob.o.position.x = ob.x }
  ob.o.rotation.y = (ob.flee ? (ob.x >= x ? 1 : -1) : ob.dir) > 0 ? -PI / 2 : PI / 2
  legs.forEach((l, i) => l.rotation.x = (ob.walk || ob.flee) ? sin(ob.t * 14 + i * PI / 2) * .6 : 0)
}
function animatePerson(ob, dt) {
  const p = ob.person
  ob.t += dt
  if (ob.kind === 'fan') {
    const c = ob.cheer ? (ob.cheer = max(0, ob.cheer - dt)) : 0
    p.root.position.y = c ? abs(sin(ob.t * 10)) * .4 : 0
    p.animate(0, !!c)
    return
  }
  if (ob.kind === 'streamer' || ob.kind === 'reporter') { p.animate(0); for (const q of p.parts ?? [p]) filming(q); return }
  // walkers (band, porter) step toward Lalu; others wave
  p.animate(ob.vz && !ob.done ? dt * 5 : 0, ob.kind === 'hawker' || ob.kind === 'dalal')
  if (ob.kind === 'band' && !ob.done) for (const q of p.parts) { q.root.position.y = abs(sin(ob.t * 8 + q.root.position.x)) * .15 }
}
function flingVehicle(ob) {
  ob.done = true; ob.flying = true
  const v = new T.Vector3((ob.x >= x ? 1 : -1) * 9, 9, -6), spin = (random() - .5) * 8
  debris.push({ o: ob.o, life: 1.8, parts: [{ m: ob.o, v, spin }] })
  objs = objs.filter(o => o !== ob)
  A.play.crunch(); A.play.thud(); shake = .45
  burst(new T.Vector3(ob.x, 1, ob.z), { n: 20, colors: [0x1f9a4a, 0xff4f6d, 0xffd23c], speed: 7, up: 6, size: .2, life: 1 })
}
function passGate(ob) {
  ob.done = true; score += 25; area = ob.area
  const bigPlace = [640, 1200, 1700, 1800, 3300].includes(ob.m) // a new area or a famous stop gets the full celebration
  popup('📍 ' + area, null, bigPlace ? 'combo' : 'fun', 1.4)
  if (!bigPlace) { A.play.pling(4); return }
  A.play.fanfare(); if (ob.m === 1200) A.play.moo(.8)
  for (const s of [-1, 1]) burst(new T.Vector3(s * 4, 5, ob.z), { n: 35, colors: [0xff4f6d, 0xffd23c, 0x23b58a, 0x4f8bff, 0xffffff], speed: 5, up: 4, size: .13, life: 2.2, flat: true, grav: 5, vz: -speed * .5 })
}
function caughtFrame(dt) {
  speed = max(0, speed - dt * 25); z -= speed * dt
  L.pose(stateT, speed > 1 ? 1 : 0); rig.position.set(x, 0, z); rig.visible = true; shadow.position.set(x, .02, z)
  owner.root.visible = true; $('hint').hidden = true
  const op = owner.root
  op.position.z = lerp(op.position.z, z + 1.6, min(1, dt * 5)); op.position.x = lerp(op.position.x, x - .6, min(1, dt * 5))
  owner.animate(0, true)
  boys.forEach((b, i) => { b.root.visible = true; b.root.position.lerp(new T.Vector3(x + (i ? 1.2 : -1.6), 0, z + 2.4 + i * .6), min(1, dt * 4)); b.animate(0, true) })
  cam.position.lerp(new T.Vector3(x + (x > 0 ? -5 : 5), 2.6, z - 3.5), min(1, dt * 2)); cam.lookAt(x, 2.6, z + .8)
  if (state === 'caught' && stateT > 1.4) gameOver()
}

// ---------------- HUD ----------------
let hintT = 0
function showHint(text) { $('hint').textContent = text; $('hint').hidden = false; hintT = 3.2 }
function updateHud() {
  $('score').textContent = views(score)
  $('meta').textContent = `📏 ${bn(Math.floor(dist))} মি · 🌿 ${bn(leavesN)}`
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
function skipIntro() { if (state === 'intro' && stateT > .3) { for (const key in intro) delete intro[key]; home.rails.forEach(rl => rl.o.visible = false); beginRun(true) } }
function again() { $('over').hidden = true; stopVoice(); A.init(); beginRun(false) }
$('best').textContent = best ? 'সেরা: ' + views(best) + ' ভিউ' : ''
$('keys').hidden = isTouch
setState('title')
z = 12; spawnChunks()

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
window.lalu = {
  frame: dt => { rawDtGuess = dt; frame(dt) }, render: () => r.render(scene, cam), start: startGame, skip: skipIntro, setLane, jump, ram,
  get objs() { return objs }, cheat(o) { if (o.gap != null) gap = o.gap; if (o.pagla != null) pagla = o.pagla; if (o.d != null) { z = -o.d; dist = o.d } },
  get s() { return { state, z, dist, speed, gap, score, lane, y, objs: objs.length, pagla } }
}
if (location.hash !== '#test') requestAnimationFrame(loop)
