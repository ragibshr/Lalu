import * as T from 'three'
import { group, mesh, box, blob, oval, line, compact, sign, rand } from './util.js'
import { cow } from './haat.js'
const { sin, cos, PI } = Math

// A narrow Dhaka galli: road toward -z, buildings from |x| = EDGE outward.
export const TILE = 16, ROAD_W = 8, EDGE = 4.7, CHUNK = 30

// ---------- road ----------
function canvasTex(w, h, draw, rx, ry) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  draw(cv.getContext('2d'), w, h)
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8
  return t
}
// One road material per area; every chunk carries its own road plane so areas can change.
const specks = (c, w, h, cols, n, sz = 2) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.globalAlpha = .55; c.fillRect(Math.random() * w, Math.random() * h, sz, sz) } c.globalAlpha = 1 }
const roadDraw = {
  galli(c, w, h) {
    c.fillStyle = '#a9a095'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#9d948a', '#b4ab9f', '#8f877d', '#b9ae98'][i % 4]; c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 70, 20 + Math.random() * 90) }
    specks(c, w, h, ['#7d766e', '#c2b9ad', '#8a7f72'], 700)
    c.globalAlpha = .6; c.strokeStyle = '#6e675f'; c.lineWidth = 2
    for (let i = 0; i < 9; i++) { c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (Math.random() - .5) * 30; y += Math.random() * 25; c.lineTo(x, y) } c.stroke() }
    c.globalAlpha = .45; c.fillStyle = '#5f5850'
    for (const x of [1 / 3, 2 / 3]) c.fillRect(x * w - 2, 0, 4, h)
    for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 3)
    c.globalAlpha = 1
    c.fillStyle = '#3f3b37'; c.fillRect(0, 0, 18, h); c.fillRect(w - 18, 0, 18, h)
    c.fillStyle = '#7b736a'; for (let y = 0; y < h; y += 32) { c.fillRect(0, y, 18, 22); c.fillRect(w - 18, y + 10, 18, 22) }
  },
  haat(c, w, h) {
    c.fillStyle = '#c99a5e'; c.fillRect(0, 0, w, h)
    specks(c, w, h, ['#b8864a', '#dcae72', '#a87a42'], 900, 3)
    c.strokeStyle = '#f0c95a'; c.lineWidth = 2; c.globalAlpha = .8
    for (let i = 0; i < 160; i++) { const x = Math.random() * w, y = Math.random() * h, a = Math.random() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.stroke() } // straw
    c.globalAlpha = .35; c.fillStyle = '#7a5530'; for (const x of [1 / 3, 2 / 3]) c.fillRect(x * w - 10, 0, 20, h)
    c.globalAlpha = 1
  },
  ghat(c, w, h) {
    c.fillStyle = '#8f8a84'; c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 21; x < w; x += 42) { c.fillStyle = ['#9a948d', '#86807a', '#a39d95'][(x + y) % 3]; c.fillRect(x + 1, y + 1, 40, 30) } // stone blocks
    specks(c, w, h, ['#6e6963', '#b0aaa2'], 500)
    c.globalAlpha = .5; c.fillStyle = '#5a5550'; for (const x of [1 / 3, 2 / 3]) c.fillRect(x * w - 2, 0, 4, h); c.globalAlpha = 1
  },
  highway(c, w, h) {
    c.fillStyle = '#4a4a4f'; c.fillRect(0, 0, w, h)
    specks(c, w, h, ['#3e3e43', '#5a5a60', '#55555b'], 1200)
    c.fillStyle = '#f2f2f2'; c.fillRect(8, 0, 6, h); c.fillRect(w - 14, 0, 6, h)
    c.fillStyle = '#ffd23c'; for (const x of [1 / 3, 2 / 3]) for (let y = 0; y < h; y += 128) c.fillRect(x * w - 3, y + 20, 6, 70)
    c.fillStyle = '#7a6a50'; c.fillRect(0, 0, 8, h); c.fillRect(w - 8, 0, 8, h)
  }
}
const sideDraw = {
  haat(c, w, h) { c.fillStyle = '#c4935a'; c.fillRect(0, 0, w, h); specks(c, w, h, ['#b8864a', '#d8a868', '#e2c27a'], 700, 4) },
  highway(c, w, h) { c.fillStyle = '#6fb24a'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { c.fillStyle = y % 64 ? '#62a640' : '#7cc054'; c.fillRect(0, y, w, 28) } specks(c, w, h, ['#4f8f32', '#9fd56a'], 600, 3) }, // rice paddies
  ghat(c, w, h) { c.fillStyle = '#8f8a84'; c.fillRect(0, 0, w, h); specks(c, w, h, ['#6e6963', '#b0aaa2'], 500, 3) },
  galli(c, w, h) { c.fillStyle = '#9a9188'; c.fillRect(0, 0, w, h) }
}
const mats = {}
function mat(kind, draw, rx, ry) {
  return mats[kind] ??= new T.MeshStandardMaterial({ map: canvasTex(256, 512, draw, rx, ry), roughness: .95 })
}
// side: 1 or -1 builds the road (once, from the right-hand chunk) and that side's ground; 0 builds both sides
export function roadPlane(p, biome, z0, len, side = 0) {
  if (side >= 0) {
    const m = new T.Mesh(new T.PlaneGeometry(ROAD_W + 1.4, len), mat('r' + biome, roadDraw[biome], 1, 2))
    m.rotation.x = -PI / 2; m.position.set(0, 0, z0 - len / 2); m.userData.keep = true; p.add(m)
  }
  for (const s of side ? [side] : [-1, 1]) {
    if (biome === 'ghat' && s < 0) continue // the river is there
    const g = new T.Mesh(new T.PlaneGeometry(60, len), mat('s' + biome, sideDraw[biome], 6, 2))
    g.rotation.x = -PI / 2; g.position.set(s * (ROAD_W / 2 + .7 + 30), -.03, z0 - len / 2); g.userData.keep = true; p.add(g)
  }
}

// Far scenery at the end of the road, one per area, riding with the camera.
export function makeSky(scene, biome) {
  const g = new T.Group(); scene.add(g)
  if (biome === 'highway' || biome === 'ghat') {
    for (let i = 0; i < 22; i++) { const a = (i / 22 - .5) * 2.6; blob(g, [0x6da58b, 0x7fb38f, 0x5e9a80][i % 3], sin(a) * 140, -2, -cos(a) * 140, 16 + rand() * 10, 6 + rand() * 9, 10) }
    if (biome === 'ghat') for (let i = 0; i < 8; i++) box(g, 0xd6d0c4, -90 + i * 25, 6, -150, 8, 12 + rand() * 20, 6)
  } else for (let i = 0; i < 26; i++) {
    const x = (i - 13) * 7 + rand() * 3, h = 12 + rand() * 30
    box(g, [0xcab8a0, 0xbfae98, 0xd6c4ab, 0xb3a28d][i % 4], x, h / 2 - 2, -150 - rand() * 20, 6 + rand() * 4, h, 6)
  }
  for (let i = 0; i < 6; i++) blob(g, 0xffffff, rand() * 160 - 80, 40 + rand() * 12, -140, 9, 2, 3)
  compact(g)
  return g
}

// ---------- buildings ----------
const wallColors = [0xe8d5b0, 0xc9e3d1, 0xf2c4a0, 0xb8cfe0, 0xe6b8c2, 0xd8d0c0, 0xf0e4a8, 0xc6b49a, 0xe0c8e8]
const shopNames = [
  ['মায়ের দোয়া স্টোর', '#b3261e'], ['বিসমিল্লাহ টেলিকম', '#1f5fa8'], ['নিউ মামা হোটেল', '#0b6b3a'], ['রহিম ভাইয়ের চা', '#7a3b12'],
  ['জননী ফার্মেসি', '#0d7a6f'], ['ভাই ভাই ক্লথ স্টোর', '#8a1c6b'], ['আল্লাহর দান ভ্যারাইটি', '#b3261e'], ['বিকাশ • ফ্লেক্সিলোড', '#d6246e'],
  ['সোনার বাংলা সেলুন', '#1f5fa8'], ['ঢাকা বিরিয়ানি হাউস', '#a5410b'], ['মদিনা হার্ডওয়্যার', '#0b6b3a'], ['লাকী ফটোকপি', '#5a2ca0'],
  ['খান মিষ্টান্ন ভান্ডার', '#b3261e'], ['ফ্রেশ ফল ঘর', '#2d7d1a'], ['নিউ মডার্ন টেইলার্স', '#1c4f86'], ['হাজী মুদি দোকান', '#7a3b12']
]
const posters = ['হারানো বিজ্ঞপ্তি: লাল গরু', 'ঈদ মোবারক', 'গরু দেখলে খবর দিন', 'ঈদের ছুটি', 'কোরবানির হাট এই দিকে']
let shopIdx = 0, posterIdx = 0
function building(p, s, z0, len, color, extraSigns) {
  const floors = 3 + Math.floor(rand() * 5), fh = 3, depth = 9
  const g = group(p, s * (EDGE + depth / 2), 0, z0 - len / 2)
  const X = -s * depth / 2 // front face (toward road) in local x
  box(g, color, 0, floors * fh / 2, 0, depth, floors * fh, len - .25)
  // ground-floor shop: dark opening, rolled shutter, hanging chips strip
  box(g, 0x2c2522, X - s * .02, 1.35, 0, .1, 2.6, len - 1.4)
  box(g, 0x8c8f93, X - s * .06, 2.85, 0, .14, .45, len - 1.2)
  for (let i = 0; i < Math.floor(len / .5) - 3; i++) box(g, [0xffcf3a, 0xff4f6d, 0x2f9bff, 0x42c35a, 0xff8a1f][i % 5], X - s * .1, 2.25 - (i % 3) * .14, -len / 2 + 1 + i * .5, .03, .32, .26)
  box(g, 0x6e4c30, X - s * .35, .55, 0, .6, 1.1, len - 2) // counter
  // windows and balconies
  for (let f = 1; f < floors; f++) {
    const y = f * fh + 1.4
    const balcony = rand() < .45
    for (let w = -1; w <= 1; w += 2) {
      const wz = w * len * .24
      box(g, 0x3a4652, X - s * .03, y, wz, .08, 1.3, 1.5)
      for (let k = -2; k <= 2; k++) box(g, 0x2a2a2a, X - s * .08, y, wz + k * .3, .03, 1.3, .04) // grill
      if (rand() < .4) box(g, 0xe9e9e9, X - s * .35, y - .5, wz + .9, .6, .45, .8) // AC unit
    }
    if (balcony) {
      box(g, 0xcfc6b8, X - s * .7, y - .75, 0, 1.4, .14, len * .55)
      for (let k = -4; k <= 4; k++) box(g, 0x5a5a5a, X - s * 1.38, y - .3, k * len * .06, .05, .8, .05)
      box(g, 0x5a5a5a, X - s * 1.38, y + .1, 0, .06, .06, len * .55)
      // washing on the line
      for (let k = 0; k < 4; k++) box(g, [0xd8342c, 0x2a6fd6, 0xf5d142, 0x3ab06a, 0xffffff][(k + f) % 5], X - s * 1.2, y + .1 - .35, -len * .2 + k * len * .13, .04, .7, .55)
      if (rand() < .5) mesh(g, new T.CylinderGeometry(.18, .14, .3, 6), 0xb5562a, X - s * 1.2, y - .55, len * .22)
    }
  }
  // roof: parapet, black water tank, dish
  const top = floors * fh
  box(g, color, 0, top + .4, len / 2 - .2, depth, .8, .2); box(g, color, X + s * .1, top + .4, 0, .2, .8, len)
  mesh(g, new T.CylinderGeometry(.6, .6, 1.3, 10), 0x1d1d1f, 0, top + .65, -len * .2)
  if (rand() < .5) mesh(g, new T.SphereGeometry(.45, 8, 6, 0, PI), 0xdddddd, X + s * .8, top + .6, len * .25).rotation.y = -s * PI / 2
  compact(g)
  // signboards (kept as their own meshes so the text stays sharp)
  const [name, col] = shopNames[shopIdx++ % shopNames.length]
  const flat = sign(g, name, col, X - s * .12, 3.45, 0, Math.min(len - 1.2, 5), .9); flat.rotation.y = -s * PI / 2
  if (extraSigns) for (const d of [1, -1]) { // projecting sign, readable as you run toward it
    const b = sign(g, name, col, X - s * 1.1, 4.8, len * .3 + d * .02, 1.9, .5); b.rotation.y = d > 0 ? 0 : PI
  }
  if (rand() < .35) { const ps = sign(g, posters[posterIdx++ % posters.length], '#f4efe2', X - s * .1, 4.4 + fh, -len * .2, 1.6, .5); ps.rotation.y = -s * PI / 2; ps.material = posterMat(ps.material) }
  return { top }
}
const pm = new Map()
function posterMat(m) { // posters: dark text on paper
  if (pm.has(m)) return pm.get(m)
  const img = m.map.image, c = img.getContext('2d'), d = c.getImageData(0, 0, img.width, img.height)
  for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i]; if (v > 240) { d.data[i] = 40; d.data[i + 1] = 30; d.data[i + 2] = 30 } }
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').putImageData(d, 0, 0)
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace
  const n = new T.MeshBasicMaterial({ map: t }); pm.set(m, n); return n
}

// Electric pole with a tangle of sagging wires across and along the galli.
function wires(p, z) {
  for (const s of [-1, 1]) {
    box(p, 0x8d8a84, s * (EDGE - .2), 4.2, z, .22, 8.4, .22)
    box(p, 0x6b6862, s * (EDGE - .2), 7.6, z, .12, .12, 1.2)
    if (s > 0) box(p, 0x555a5f, s * (EDGE - .5), 5.6, z, .5, .7, .5) // transformer box
  }
  for (let k = 0; k < 6; k++) {
    const y = 7.3 + k * .2, sag = .5 + rand() * 1.1, dz = (rand() - .5) * 6
    line(p, 0x1b1b1b, [[-EDGE, y, z, .016], [-1.5, y - sag * .8, z + dz * .4, .016], [1.5, y - sag * .8, z + dz * .7, .016], [EDGE, y + (rand() - .5) * .4, z + dz, .016]])
  }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const y = 6.8 + k * .18
    line(p, 0x222222, [[s * (EDGE - .25), y, z, .022], [s * (EDGE - .3), y - .9 - k * .2, z - CHUNK / 2, .022], [s * (EDGE - .25), y, z - CHUNK, .022]])
  }
  // a cable coil hanging off the pole
  for (let k = 0; k < 3; k++) { const t = mesh(p, new T.TorusGeometry(.35 + k * .05, .025, 4, 14), 0x1b1b1b, EDGE - .5, 5.9 - k * .1, z + .3); t.rotation.y = PI / 2 }
}
// Eid string lights + cloth banner across the street.
const bulbCols = [0xff3b3b, 0xffd93b, 0x3bff7a, 0x3bb5ff, 0xff7af5]
function eidLights(p, z) {
  const q = group(p)
  for (let k = 0; k < 2; k++) {
    const y = 5.2 + k * .9
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, x = -EDGE + t * EDGE * 2, sag = sin(t * PI) * .7
      mesh(q, new T.SphereGeometry(.08, 5, 4), bulbCols[(i + k) % 5], x, y - sag, z - k * .4)
    }
  }
  compact(q)
  const m = q.children[0]; m.material = new T.MeshBasicMaterial({ vertexColors: true }); m.userData.keep = true; q.userData.keep = true
  return q
}
function galliChunk(s, k, gap = 0) {
  const root = new T.Group(), p = group(root), b = group(root)
  let zc = -gap // leave an open corner for a cross street
  while (zc > -CHUNK + 2) {
    const len = Math.min(6 + Math.floor(rand() * 4), CHUNK + zc)
    building(b, s, zc, len, wallColors[Math.floor(rand() * wallColors.length)], rand() < .55)
    zc -= len
  }
  if (s > 0) wires(p, -4 - Math.max(0, -zc > 0 ? 0 : 0))
  if (s > 0 && k % 2 === 0) eidLights(root, -18)
  // street clutter at the road edge
  if (k % 3 === 0) { // tea stall bench + kettle on a little stove
    box(p, 0x7a4a26, s * (EDGE - .7), .45, -12, .5, .08, 2.4)
    for (const d of [-1, 1]) box(p, 0x5a361b, s * (EDGE - .7), .22, -12 + d * 1, .08, .45, .4)
    mesh(p, new T.CylinderGeometry(.18, .22, .35, 8), 0xb0b0b0, s * (EDGE - .5), 1.25, -14)
  }
  if (k % 3 === 1) for (let i = 0; i < 3; i++) mesh(p, new T.CylinderGeometry(.25, .22, .7, 8), [0x2b7de0, 0x3b9b47, 0xd8542a][i], s * (EDGE - .5), .35, -20 - i * .6) // drums/bins
  if (k % 3 === 2) { box(p, 0x6b4a2e, s * (EDGE - .6), .5, -8, .8, 1, .8); box(p, 0x6b4a2e, s * (EDGE - .6), 1.3, -8.2, .7, .6, .7) } // sacks/crates
  compact(p)
  roadPlane(root, 'galli', 0, CHUNK, s)
  return root
}

// ---------- গরুর হাট: bamboo pens with cows, tarpaulin tents, price boards ----------
const tarp = [0x2a6fd6, 0xff8a1f, 0xe8302e, 0x23b58a, 0xffd23c]
const prices = ['দাম: ৮০,০০০', 'দাম: ১,২০,০০০', 'দাম: ৫৫,০০০', 'লাল গরু: ২ লাখ', 'হাসিল ঘর', 'ইজারাদার অফিস', 'পশুর ডাক্তার']
let priceIdx = 0
function haatChunk(s, k) {
  const root = new T.Group(), p = group(root)
  for (let j = 0; j < 2; j++) {
    const zc = -6 - j * 15, xc = s * (EDGE + 4)
    // tent: four bamboo poles and a striped tarp
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(p, 0xd59441, xc + a * 3.2, 1.8, zc + b * 4.5, .14, 3.6, .14)
    for (let i = 0; i < 6; i++) box(p, i % 2 ? tarp[(k + j) % 5] : 0xf6f0e0, xc, 3.65 + (i === 2 || i === 3 ? .25 : 0), zc - 3.75 + i * 1.5, 6.8, .08, 1.5)
    // tethering rail
    box(p, 0xd59441, xc - s * 2.6, .9, zc, .1, .1, 9)
    blob(p, 0xf0c24a, xc + s * 2.2, .3, zc + 3, .9, .35, .7)
  }
  if (s > 0 && k % 2) { box(p, 0x4a4a4f, s * (EDGE + 1.2), .6, -24, 1.2, 1.2, 1.6); mesh(p, new T.CylinderGeometry(.08, .08, .8, 6), 0x222222, s * (EDGE + 1.2), 1.5, -24) } // generator
  for (let i = 0; i < 3; i++) mesh(p, new T.ConeGeometry(.08, .35, 4), 0xf0c95a, s * (EDGE + rand() * 10), .15, -rand() * CHUNK)
  compact(p)
  for (let j = 0; j < 2; j++) {
    const zc = -6 - j * 15, xc = s * (EDGE + 4)
    for (let c = 0; c < 2; c++) cow(root, xc - s * 1.2, zc - 2 + c * 4, [0x6f3422, 0xe6c58f, 0x2a2522, 0xffefd7, 0x8a4a2a][(k + j + c) % 5], .8 + (c * .1))
    const b = sign(root, prices[priceIdx++ % prices.length], '#a22a22', xc - s * 3.2, 2.2, zc + 3.5, 1.7, .45); b.rotation.y = -s * PI / 2
  }
  if (k % 3 === 0) { const ban = sign(root, 'গাবতলী পশুর হাট', '#0b6b3a', s * (EDGE + .3), 3.4, -15, 4, 1); ban.rotation.y = -s * PI / 2 }
  if (s > 0 && k % 2 === 0) eidLights(root, -12)
  roadPlane(root, 'haat', 0, CHUNK, s)
  return root
}

// ---------- বেড়িবাঁধ: the embankment road with the Turag river and boats on the left, sand/brick depots on the right ----------
const godowns = ['ইটের আড়ত', 'মেসার্স রহমান ট্রেডার্স', 'বালুর গদি', 'বেড়িবাঁধ টি স্টল', 'মাঝি ভাইয়ের হোটেল']
let godIdx = 0
function ghatChunk(s, k) {
  const root = new T.Group(), p = group(root)
  if (s < 0) {
    box(p, 0x7d7770, -EDGE - .3, .2, -15, .6, .6, CHUNK) // river wall
    const water = new T.Mesh(new T.PlaneGeometry(80, CHUNK), new T.MeshStandardMaterial({ color: 0x5b8fa0, roughness: .2, metalness: .2 }))
    water.rotation.x = -PI / 2; water.position.set(-EDGE - 40.6, -.6, -15); water.userData.keep = true; root.add(water)
    // wooden boats
    for (let j = 0; j < 2; j++) {
      const b = group(p, -EDGE - 4 - j * 6 - rand() * 3, -.5, -8 - j * 13)
      oval(b, 0x6b4a2e, 0, .2, 0, .9, .35, 3.2)
      const roof = mesh(b, new T.CylinderGeometry(.9, .9, 2.2, 10, 1, true, 0, PI), 0x3a3a3a, 0, .5, .2); roof.rotation.z = PI / 2; roof.rotation.y = PI / 2
    }
    if (k % 2 === 0) { // a bulkhead barge loaded with bricks (বাল্কহেড)
      const L = group(p, -EDGE - 14, -.45, -15)
      box(L, 0x3a3f45, 0, .3, 0, 5, .9, 16); box(L, 0xd8342c, 0, .78, 0, 5.02, .08, 16.02)
      for (let i = 0; i < 4; i++) box(L, 0xb5553a, 0, 1.2, -6 + i * 4, 4, .8 + (i % 2) * .4, 3.4) // brick heaps
      box(L, 0x2a6fd6, 0, 1.4, 7.2, 2.4, 1.4, 1.4)
    }
  } else {
    let zc = 0
    while (zc > -CHUNK + 2) {
      const len = 7 + Math.floor(rand() * 4), g = group(p, s * (EDGE + 4.5), 0, zc - len / 2)
      box(g, [0xb7b0a4, 0xa8b4bc, 0xc2a88a][Math.floor(rand() * 3)], 0, 2.2, 0, 9, 4.4, len - .3)
      box(g, 0x8f9aa3, 0, 4.6, 0, 9.6, .15, len).rotation.x = .05 // tin roof
      box(g, 0x3a3330, -s * 4.52, 1.5, 0, .05, 2.8, len * .55)
      for (let i = 0; i < 6; i++) blob(g, 0xc9a66b, -s * 5.2 - (i % 2) * .7, .35 + Math.floor(i / 3) * .55, (i % 3 - 1) * .8, .4, .3, .45) // sacks outside
      zc -= len
    }
  }
  if (k % 2 === 0) box(p, s * 0 + 0x8a5a2b, s * (EDGE - .6), .5, -20, .7, 1, 1.5) // crate stack
  compact(p)
  if (s > 0) { const g = sign(root, godowns[godIdx++ % godowns.length], '#1c4f86', s * (EDGE - .05), 3.6, -6, 3.2, .8); g.rotation.y = -s * PI / 2 }
  if (s < 0 && k % 3 === 0) { const g = sign(root, 'তুরাগ নদী', '#1c4f86', -EDGE + .3, 3, -20, 3.6, .9); g.rotation.y = PI / 2; box(root, 0x6d6d70, -EDGE + .2, 1.3, -20, .15, 2.6, .15) }
  roadPlane(root, 'ghat', 0, CHUNK, s)
  return root
}

// ---------- মহাসড়ক: paddy fields, palm and banana trees, billboards ----------
const boards = ['লালু ভুসি — গরু খায় খুশি', 'বগুড়ার মিষ্টি দই', 'মানিকগঞ্জ ৩০ কি.মি.', 'আরিচা ঘাট ২০ কি.মি.', 'সাবধানে চালান', 'গ্রামের হোটেল — গরম ভাত']
let boardIdx = 0
function highwayChunk(s, k) {
  const root = new T.Group(), p = group(root)
  for (let i = 0; i < 4; i++) {
    const x = s * (EDGE + 4 + rand() * 18), z = -rand() * CHUNK
    if (i % 2) { box(p, 0x8a5a2b, x, 3, z, .25, 6, .25); for (let j = 0; j < 7; j++) { const l = group(p, x, 6, z); l.rotation.y = j * PI * 2 / 7; blob(l, j % 2 ? 0x226d37 : 0x499435, 1.2, -.2, 0, 1.5, .18, .45).rotation.z = -.4 } }
    else { box(p, 0x784123, x, 1.5, z, .4, 3, .4); for (let j = 0; j < 3; j++) blob(p, [0x298657, 0x519d37, 0x74b736][j], x + (j - 1) * .9, 3.8 + rand(), z, 1.6, 1.4, 1.6) }
  }
  box(p, 0x8d8a84, s * (EDGE + .6), 4, -8, .25, 8, .25); box(p, 0x8d8a84, s * (EDGE + .6), 7.6, -8, 1.6, .12, .12) // pylon
  if (k % 3 === 1) { blob(p, 0x8a6a40, s * (EDGE + 7), 1, -18, 2, 1.4, 2); mesh(p, new T.ConeGeometry(2.6, 1.6, 6), 0xb8862f, s * (EDGE + 7), 2.6, -18) } // village hut with straw roof
  compact(p)
  if (k % 2 === 0) {
    const bx = s * (EDGE + 3)
    for (const d of [-1, 1]) box(root, 0x6d6d70, bx + d * 1.6, 2, -22, .15, 4, .15)
    const b = sign(root, boards[boardIdx++ % boards.length], ['#b3261e', '#1c4f86', '#0b6b3a'][k % 3], bx, 4.4, -21.9, 4.2, 1.3); b.rotation.y = 0
  }
  roadPlane(root, 'highway', 0, CHUNK, s)
  return root
}
// ---------- আমিনবাজার ব্রিজ: concrete parapets and lamp posts, the river far below on both sides ----------
function bridgeChunk(s, k) {
  const root = new T.Group(), p = group(root)
  box(p, 0xc9c4ba, s * (ROAD_W / 2 + .45), .55, -15, .5, 1.1, CHUNK)
  box(p, 0xb3aea4, s * (ROAD_W / 2 + .45), 1.12, -15, .62, .1, CHUNK)
  for (let z = -3; z > -CHUNK; z -= 10) { box(p, 0x8d8a84, s * (ROAD_W / 2 + .5), 3.2, z, .15, 4.2, .15); box(p, 0x8d8a84, s * (ROAD_W / 2 - .1), 5.2, z, 1.2, .1, .1); box(p, 0xfff3b0, s * (ROAD_W / 2 - .65), 5.1, z, .4, .12, .25) }
  box(p, 0x9c978e, s * (ROAD_W / 2 + .3), -3, -15, 1.2, 6, 2) // pier
  compact(p)
  const water = new T.Mesh(new T.PlaneGeometry(120, CHUNK), new T.MeshStandardMaterial({ color: 0x5b8fa0, roughness: .2, metalness: .2 }))
  water.rotation.x = -PI / 2; water.position.set(s * 60, -7, -15); water.userData.keep = true; root.add(water)
  if (s > 0) {
    const m = new T.Mesh(new T.PlaneGeometry(ROAD_W + 1.4, CHUNK), mat('rhighway', roadDraw.highway, 1, 2))
    m.rotation.x = -PI / 2; m.position.set(0, 0, -15); m.userData.keep = true; root.add(m)
    box(root, 0x8f8a84, 0, -.4, -15, ROAD_W + 1.4, .8, CHUNK) // deck edge
  }
  if (k % 3 === 0 && s < 0) { const b = sign(root, 'তুরাগ নদী', '#1c4f86', s * (ROAD_W / 2 + .5), 1.9, -10, 2, .5); b.rotation.y = PI / 2 }
  return root
}
export function makeChunk(biome, s, k) {
  if (biome === 'corner') return galliChunk(s, k, 11)
  return { galli: galliChunk, haat: haatChunk, ghat: ghatChunk, bridge: bridgeChunk, highway: highwayChunk }[biome](s, k)
}

// ---------- overhead area banner (milestone) ----------
export function makeAreaBanner(text) {
  const o = new T.Group()
  for (const s of [-1, 1]) box(o, 0xd59441, s * (EDGE - .3), 3, 0, .16, 6, .16)
  box(o, 0x834221, 0, 5.4, 0, EDGE * 2, .1, .1)
  compact(o)
  eidLights(o, .3)
  const a = sign(o, text, '#0b6b3a', 0, 4.8, .06, 4.6, 1.1); a.rotation.y = 0
  const b = sign(o, text, '#0b6b3a', 0, 4.8, -.06, 4.6, 1.1); b.rotation.y = PI
  return o
}

// Green Bangladesh road sign on a gantry over the road (street names come from OpenStreetMap).
export function makeRoadSign(text, sub) {
  const o = new T.Group()
  for (const s of [-1, 1]) box(o, 0x8d8a84, s * (EDGE - .3), 3.2, 0, .2, 6.4, .2)
  box(o, 0x8d8a84, 0, 6.2, 0, EDGE * 2, .15, .15)
  compact(o)
  const a = sign(o, text, '#0a6b3a', 0, 5.3, .08, 5.2, 1.2); a.rotation.y = 0
  if (sub) { const b = sign(o, sub, '#0a6b3a', 0, 4.4, .08, 3.6, .6); b.rotation.y = 0 }
  return o
}
// A T-junction: a cross street and a big arrow showing which way the real road turns.
export function makeJunction(text, dir) {
  const o = new T.Group()
  const m = new T.Mesh(new T.PlaneGeometry(60, ROAD_W), mat('rgalli', roadDraw.galli, 1, 1))
  m.rotation.x = -PI / 2; m.rotation.z = PI / 2; m.position.set(0, .005, 0); o.add(m)
  for (const s of [-1, 1]) box(o, 0x8d8a84, s * (EDGE - .3), 2.5, 8, .2, 5, .2)
  const board = group(o, dir * 1.2, 0, 8)
  box(board, 0xffffff, 0, 3.6, -.02, 4.4, 1.6, .05)
  const arrow = sign(board, (dir > 0 ? '→ ' : '← ') + text, '#0a6b3a', 0, 3.6, .06, 4.2, 1.4); arrow.rotation.y = 0
  return o
}

// ---------- the building gate where Lalu is tied (start of the story, z +2..+26) ----------
export function makeHome(scene) {
  const g = group(scene)
  roadPlane(g, 'galli', 30, 30)
  for (const s of [-1, 1]) {
    building(g, s, 26, 8, s < 0 ? 0xf2c4a0 : 0xc9e3d1, true)
    building(g, s, 18, 8, s < 0 ? 0xe8d5b0 : 0xe6b8c2, true)
    building(g, s, 10, 5, s < 0 ? 0xb8cfe0 : 0xf0e4a8, false)
    building(g, s, 5, 5, s < 0 ? 0xd8d0c0 : 0xe0c8e8, true)
  }
  // apartment gate "শান্তি নীড়" right behind Lalu
  const gate = group(g, 0, 0, 15)
  for (const s of [-1, 1]) box(gate, 0x6d6d70, s * 2.6, 1.8, 0, .4, 3.6, .4)
  box(gate, 0x2d2f33, 0, 1.4, .2, 4.8, 2.8, .08)
  for (let i = -6; i <= 6; i++) box(gate, 0x45474d, i * .37, 1.4, .1, .05, 2.8, .05)
  box(gate, 0x6d6d70, 0, 3.75, 0, 5.6, .35, .45)
  compact(gate)
  sign(gate, 'শান্তি নীড়', '#1c4f86', 0, 4.3, 0, 2.6, .65)
  // banner and lights for Eid
  eidLights(g, 10)
  const ban = sign(g, 'ঈদ মোবারক', '#0b6b3a', 0, 6.1, 10.05, 3.6, .9); ban.rotation.y = PI
  // the temporary bamboo pen in front of the gate (the rails break in the intro)
  const rails = []
  for (const y of [.6, 1.25]) rails.push({ o: box(g, 0xd59441, 0, y, 9.3, 4.2, .14, .14), y })
  for (const x of [-2.1, 2.1]) box(g, 0x834221, x, .8, 9.3, .2, 1.6, .2)
  for (const x of [-2.1, 2.1]) for (const y of [.6, 1.25]) box(g, 0xd59441, x, y, 11.6, .14, .14, 4.6)
  // a heap of straw and a bucket
  blob(g, 0xf0c24a, 1.2, .3, 13.2, .8, .4, .7)
  mesh(g, new T.CylinderGeometry(.28, .22, .45, 10), 0x2f7fd6, -1.3, .22, 13)
  return { g, rails }
}
