import * as T from 'three'
import { group, mesh, box, blob, oval, compact, sign, rand } from './util.js'
import { shop, cow, wood, bamboo } from './haat.js'
const { sin, cos, PI } = Math

// ---------- obstacles and pick-ups (templates are cloned, sharing geometry) ----------
function crate() {
  const o = new T.Group()
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) box(o, i === 1 ? 0xb2612c : 0xe6974d, 0, .22 + i * .37, s * .65, 1.7, .32, .1)
    box(o, 0x914620, s * .77, .57, 0, .14, 1.14, 1.29)
    box(o, 0xffca76, 0, .59, s * .715, 1.78, .14, .067).rotation.z = .54 * s
  }
  for (let k = -1; k <= 1; k++) for (const t of [-1, 1]) blob(o, (k + t) % 2 ? 0xf94319 : 0x67af22, k * .485, 1.09, t * .26, .27, .27, .27)
  return o
}
function hay() {
  const o = new T.Group()
  for (let i = 0; i < 4; i++) box(o, [0xdb8d20, 0xffbe36, 0xf8ac25, 0xe6a02b][i], 0, .11 + i * .2, 0, 2.1 - i * .05, .205, 1.0)
  for (const s of [-1, 1]) box(o, 0x84552a, s * .6, .42, 0, .1, .86, 1.05)
  for (let i = 0; i < 9; i++) mesh(o, new T.ConeGeometry(.05, .35, 3), 0xffd25a, -.9 + i * .22, .86, (i % 3 - 1) * .3).rotation.z = (i % 2 - .5) * .9
  return o
}
// Rickshaw van loaded with watermelons — too tall to jump, dodge it.
function van() {
  const o = new T.Group()
  box(o, 0x2f6fb0, 0, .75, 0, 1.7, .14, 2.3)
  for (const s of [-1, 1]) {
    box(o, 0xffc93c, s * .85, .95, 0, .08, .35, 2.3)
    const w = mesh(o, new T.TorusGeometry(.42, .07, 6, 16), 0x262033, s * .82, .45, .6); w.rotation.y = PI / 2
    for (let k = 0; k < 3; k++) box(o, 0x9a9aa2, s * .82, .45, .6, .03, .8, .03).rotation.x = k * PI / 3
  }
  const f = mesh(o, new T.TorusGeometry(.36, .07, 6, 16), 0x262033, 0, .39, -1.45); f.rotation.y = PI / 2
  box(o, 0x444455, 0, .95, -1.35, .08, 1.0, .08)
  box(o, 0xcc3333, 0, 1.45, -1.35, .9, .07, .07)
  box(o, 0xe23b5a, 0, 1.15, -1.0, .5, .12, .45)
  for (let i = 0; i < 6; i++) {
    const m = oval(o, 0x2d8a3a, (i % 3 - 1) * .5, 1.12 + (i > 2 ? .38 : 0), (i % 2) * .5 + .1 - (i > 2 ? .2 : 0), .28, .26, .36)
    m.rotation.x = .3
  }
  oval(o, 0x46b04a, 0, 1.85, .15, .26, .24, .34)
  for (let i = 0; i < 5; i++) mesh(o, new T.ConeGeometry(.12, .4, 3), [0xff4f6d, 0xffd23c, 0x23b58a][i % 3], -.7 + i * .35, 1.85 + (i % 2) * .1, -1.1).rotation.x = PI
  return o
}
function chicken() {
  const o = new T.Group(), b = new T.Group(); o.add(b)
  oval(b, 0xfffaf0, 0, .38, 0, .26, .22, .3)
  oval(b, 0xfffaf0, 0, .6, -.18, .13, .15, .13)
  mesh(b, new T.ConeGeometry(.04, .12, 4), 0xffa520, 0, .6, -.33).rotation.x = -PI / 2
  for (let i = 0; i < 3; i++) oval(b, 0xe8302e, 0, .76, -.12 - i * .07, .03, .06, .03)
  oval(b, 0xe8302e, 0, .5, -.27, .03, .05, .02)
  oval(b, 0xe9d6b0, 0, .5, .3, .1, .14, .08).rotation.x = -.6
  for (const s of [-1, 1]) {
    oval(b, 0x221a1a, s * .08, .64, -.26, .025, .025, .025)
    box(b, 0xf0a020, s * .07, .1, 0, .03, .2, .03)
    const w = group(b, s * .24, .4, 0); oval(w, 0xf3ead6, s * .05, 0, 0, .06, .14, .22); o.userData['w' + s] = w
  }
  return o
}
function grass() {
  const o = new T.Group()
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * PI * 2, r = i ? .14 : 0
    mesh(o, new T.ConeGeometry(.08, .75, 4), [0x3aa83a, 0x6ccf3c, 0x2e8b3e][i % 3], cos(a) * r, .1, sin(a) * r).rotation.set(sin(a) * .35, 0, cos(a) * .35)
  }
  mesh(o, new T.CylinderGeometry(.17, .17, .1, 8), 0xffc23d, 0, -.05, 0)
  return o
}
function chili() {
  const o = new T.Group()
  const c = mesh(o, new T.ConeGeometry(.2, .9, 8), 0xff2a10, 0, 0, 0); c.rotation.z = PI * .85
  c.material.emissive.set(0x991000)
  mesh(o, new T.CylinderGeometry(.08, .12, .15, 6), 0x2c9a2c, .12, .45, 0).rotation.z = -.4
  mesh(o, new T.CylinderGeometry(.03, .03, .2, 5), 0x2c9a2c, .2, .58, 0).rotation.z = -.9
  return o
}
function puddle() {
  const o = new T.Group()
  const a = blob(o, 0x6b4a2e, 0, .01, 0, 1.0, .02, 1.3), b = blob(o, 0x5d88a0, .1, .03, .1, .75, .02, .95)
  b.material.roughness = .1; b.material.metalness = .3
  return o
}
function gate(text) {
  const o = new T.Group()
  for (const s of [-1, 1]) {
    box(o, bamboo, s * 4.5, 2.6, 0, .2, 5.2, .2)
    oval(o, 0xffb32b, s * 4.5, 5.35, 0, .3, .3, .3)
  }
  box(o, wood, 0, 4.85, 0, 9.2, .14, .16)
  for (let i = -7; i <= 7; i++) mesh(o, new T.ConeGeometry(.3, .6, 3), [0xf54044, 0xffbd03, 0x009b99][(i + 9) % 3], i * .6, 4.5, 0).rotation.x = PI
  compact(o)
  const s = sign(o, text, '#a22a22', 0, 5.55, .05, 3.6, .9); s.rotation.y = 0
  const s2 = sign(o, text, '#a22a22', 0, 5.55, -.05, 3.6, .9); s2.rotation.y = PI
  return o
}
const templates = {}
function tpl(kind, make) { return (templates[kind] ??= make()).clone() }
export const makeCrate = () => tpl('crate', crate)
export const makeHay = () => tpl('hay', hay)
export const makeVan = () => { const o = tpl('van', van); return o }
export const makeGrass = () => tpl('grass', () => { const g = grass(); compact(g); return g })
export const makeChili = () => tpl('chili', chili)
export const makePuddle = () => tpl('puddle', puddle)
export function makeChicken() {
  const t = templates.chicken ??= chicken(), o = t.clone()
  o.userData.wings = o.children[0].children.filter(c => c.isGroup)
  return o
}
const gates = new Map()
export function makeGate(text) { if (!gates.has(text)) gates.set(text, gate(text)); return gates.get(text).clone() }

// ---------- road and ground ----------
function canvasTex(w, h, draw, rx, ry) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  draw(cv.getContext('2d'), w, h)
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8
  return t
}
export const TILE = 16, ROAD_W = 8.6
export function makeGround(scene) {
  const g = new T.Group(); scene.add(g)
  const road = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#d9a466'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) { c.fillStyle = ['#c99257', '#e6b779', '#b98549', '#f0c58a'][i % 4]; c.globalAlpha = .55; c.beginPath(); c.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3, 0, 0, 7); c.fill() }
    c.globalAlpha = .35; c.fillStyle = '#a5703c'
    for (const x of [.36, .64]) c.fillRect(x * w - 14, 0, 28, h) // wheel ruts
    c.globalAlpha = 1; c.fillStyle = '#fff3cf'
    for (const x of [1 / 3, 2 / 3]) for (let y = 0; y < h; y += 128) c.fillRect(x * w - 3, y + 20, 6, 70)
    c.fillStyle = '#8f5a2e'; c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h)
  }, 1, 160 / TILE)
  const roadMesh = new T.Mesh(new T.PlaneGeometry(ROAD_W, 160), new T.MeshStandardMaterial({ map: road, roughness: .95 }))
  roadMesh.rotation.x = -PI / 2; roadMesh.position.set(0, 0, -60); g.add(roadMesh)
  const field = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#7cc04f'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 700; i++) { c.fillStyle = ['#6ab243', '#8fd05c', '#5fa63b', '#a3d96b'][i % 4]; c.fillRect(Math.random() * w, Math.random() * h, 3, 7) }
  }, 14, 160 / TILE)
  const fieldMesh = new T.Mesh(new T.PlaneGeometry(220, 160), new T.MeshStandardMaterial({ map: field, roughness: 1 }))
  fieldMesh.rotation.x = -PI / 2; fieldMesh.position.set(0, -.02, -60); g.add(fieldMesh)
  return g
}

// Far hills and clouds ride along with the camera so they never run out.
export function makeSky(scene) {
  const g = new T.Group(); scene.add(g)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18 - .5) * 2.4, r = 120
    blob(g, [0x6da58b, 0x7fb38f, 0x5e9a80][i % 3], sin(a) * r, -2, -cos(a) * r, 14 + rand() * 10, 8 + rand() * 12, 10)
  }
  for (let i = 0; i < 9; i++) blob(g, 0xffffff, rand() * 160 - 80, 22 + rand() * 12, -90 - rand() * 20, 7, 1.8, 3)
  compact(g)
  return g
}

// ---------- roadside chunks ----------
export const CHUNK = 30
const shopNames = ['চায়ের দোকান', 'মুদি দোকান', 'মিষ্টিমুখ', 'রিকশা গ্যারেজ', 'লালু হোটেল', 'পান-সুপারি', 'সেলুন', 'ডাব বিক্রি']
let nameIdx = 0
function tree(p, x, z) {
  const t = group(p, x, 0, z), h = 2.5 + rand() * 2
  box(t, 0x784123, 0, h / 2, 0, .4, h, .4)
  for (let k = 0; k < 3; k++) blob(t, [0x298657, 0x519d37, 0x74b736][k], (k - 1) * .9, h + .6 + rand() * 1.2, (rand() - .5), 1.5 + rand() * .6, 1.4, 1.5)
}
function palm(p, x, z) {
  box(p, 0x8a5a2b, x, 3, z, .25, 6, .25)
  for (let j = 0; j < 7; j++) { const l = group(p, x, 6, z); l.rotation.y = j * PI * 2 / 7; blob(l, j % 2 ? 0x226d37 : 0x499435, 1.2, -.2, 0, 1.5, .18, .45).rotation.z = -.4 }
}
function banana(p, x, z) {
  box(p, 0x6f9a3a, x, .9, z, .22, 1.8, .22)
  for (let j = 0; j < 5; j++) { const l = group(p, x, 1.8, z); l.rotation.y = j * 1.3; blob(l, 0x5cae3a, .7, .1, 0, .9, .08, .3).rotation.z = .5 }
}
function hut(p, x, z, s, color) {
  const h = group(p, x, 0, z); h.rotation.y = -s * PI / 2
  box(h, color, 0, 1.3, 0, 4.4, 2.6, 3)
  for (const t of [-1, 1]) box(h, 0xc84e31, 0, 3.05, t * .95, 5, .18, 2.3).rotation.x = t * .5
  box(h, 0x703920, 0, 1, 1.52, 1, 2, .1)
  box(h, 0x285451, 1.4, 1.5, 1.52, .8, .7, .1)
  return h
}
function stall(p, x, z, s) {
  const h = group(p, x, 0, z); h.rotation.y = -s * PI / 2
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(h, bamboo, a * 1.4, 1.2, b * .9, .1, 2.4, .1)
  for (let j = 0; j < 6; j++) box(h, j % 2 ? 0xe64026 : 0xffedbe, (j - 2.5) * .5, 2.45, 0, .5, .08, 2.2).rotation.x = .12
  box(h, 0x885537, 0, .5, .6, 2.6, 1, .6)
  for (let i = -2; i <= 2; i++) mesh(h, new T.CylinderGeometry(.1, .08, .2, 6), 0xfaf1da, i * .45, 1.1, .6)
  return h
}
function fence(p, s, z0) {
  for (let z = 0; z > -CHUNK; z -= 3) {
    box(p, 0xaf6232, s * 5.4, .5, z0 + z, .15, 1, .15)
    box(p, 0xf2bb66, s * 5.4, .7, z0 + z - 1.5, .08, .1, 3)
  }
}
function haystack(p, x, z) { blob(p, 0xf0b23a, x, .9, z, 1.3, 1.3, 1.3); box(p, 0x8a5a2b, x, 2.4, z, .1, 1, .1) }
function pond(p, x, z) {
  const w = blob(p, 0x4aa3c4, x, .02, z, 3.5, .04, 2.4); w.material.metalness = .2; w.material.roughness = .15
  blob(p, 0x77b15a, x, 0, z, 3.9, .03, 2.8)
  for (let i = 0; i < 6; i++) mesh(p, new T.ConeGeometry(.05, .8, 3), 0x3f7f2f, x + (rand() - .5) * 6, .4, z + (rand() > .5 ? 2.3 : -2.3))
}
function pole(p, s, z) { box(p, 0x7a6a5a, s * 5.9, 3, z, .18, 6, .18); box(p, 0x7a6a5a, s * 5.9, 5.6, z, 1.2, .1, .1) }
export function makeChunk(s, k) {
  const root = new T.Group(), p = group(root)
  const kind = k % 6
  if (kind !== 3) fence(p, s, 0)
  pole(p, s, -2)
  if (kind === 0) { hut(p, s * 10, -12, s, [0xffca74, 0x66bcaf, 0xf5a7a7][k % 3]); tree(p, s * 15, -24); banana(p, s * 7, -22) }
  if (kind === 1) { stall(p, s * 8, -15, s); palm(p, s * 13, -5); palm(p, s * 14, -25) }
  if (kind === 2) { pond(p, s * 13, -15); tree(p, s * 8, -4); banana(p, s * 7.5, -27) }
  if (kind === 3) { stall(p, s * 7.5, -10, s); hut(p, s * 12, -22, s, 0x9fd3e6); banana(p, s * 6.5, -27) }
  if (kind === 4) { haystack(p, s * 9, -8); haystack(p, s * 12, -14); tree(p, s * 16, -24); tree(p, s * 9, -26) }
  if (kind === 5) { tree(p, s * 8, -6); tree(p, s * 12, -14); palm(p, s * 9, -24); banana(p, s * 15, -20) }
  for (let i = 0; i < 4; i++) mesh(p, new T.ConeGeometry(.08, .35, 4), 0x4f8a2f, s * (5 + rand() * 12), .15, -rand() * CHUNK)
  compact(p)
  if (kind === 1 || kind === 3) {
    const g = sign(root, shopNames[nameIdx++ % shopNames.length], '#07534a', s * (kind === 1 ? 8 : 7.5) - s * 1.6, 2.9, kind === 1 ? -15 : -10, 2.6, .66)
    g.rotation.y = -s * PI / 2
  }
  return root
}

// ---------- the haat where the story starts (z from +2 to +28, Lalu looks toward -z) ----------
export function makeHaat(scene) {
  const g = group(scene)
  const ground = blob(g, 0xdca35f, 0, -.01, 15, 14, .02, 15)
  const arch = group(g, 0, 0, 2.5)
  for (const a of [-1, 1]) box(arch, bamboo, 4.65 * a, 2.99, 0, .115, 6, .115)
  box(arch, wood, 0, 5.88, 0, 9.5, .105, .13)
  for (let i = -7; i <= 7; i++) mesh(arch, new T.ConeGeometry(.34, .74, 3), [0xb81926, 0xffb300, 0x007b64][(i + 9) % 3], i * .6, 5.48, 0).rotation.x = PI
  compact(arch)
  sign(arch, 'লালুর হাট', '#07534a', 0, 6.69, -.05, 5.65, 1.46).rotation.y = PI
  for (const s of [-1, 1]) {
    shop(g, 7.5 * s, 8, -s * PI / 2, s < 0 ? 4 : 0)
    shop(g, 7.5 * s, 17, -s * PI / 2, s < 0 ? 2 : 1)
    shop(g, 7.5 * s, 25, -s * PI / 2, s < 0 ? 3 : 4)
  }
  // Lalu's pen: two bamboo rails in front of him (these break in the intro)
  const rails = []
  for (const y of [.6, 1.25]) {
    const r = box(g, bamboo, 0, y, 9.3, 4.2, .14, .14); rails.push({ o: r, y })
  }
  for (const x of [-2.1, 2.1]) box(g, wood, x, .8, 9.3, .2, 1.6, .2)
  for (const x of [-2.1, 2.1]) for (const y of [.6, 1.25]) box(g, bamboo, x, y, 11.5, .14, .14, 4.4)
  cow(g, -4.2, 13.5, 0xffefd7, .85)
  return { g, rails }
}
