import * as T from 'three'
import { group, mesh, box, blob, oval, line, compact, sign, rand } from './util.js'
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
export function makeGround(scene) {
  const g = new T.Group(); scene.add(g)
  const road = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = '#a9a095'; c.fillRect(0, 0, w, h)
    // patched concrete slabs
    for (let i = 0; i < 40; i++) { c.fillStyle = ['#9d948a', '#b4ab9f', '#8f877d', '#b9ae98'][i % 4]; c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 70, 20 + Math.random() * 90) }
    for (let i = 0; i < 700; i++) { c.fillStyle = ['#7d766e', '#c2b9ad', '#8a7f72'][i % 3]; c.globalAlpha = .5; c.fillRect(Math.random() * w, Math.random() * h, 2, 2) }
    c.globalAlpha = .6; c.strokeStyle = '#6e675f'; c.lineWidth = 2
    for (let i = 0; i < 9; i++) { c.beginPath(); let x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (Math.random() - .5) * 30; y += Math.random() * 25; c.lineTo(x, y) } c.stroke() } // cracks
    c.globalAlpha = .45; c.fillStyle = '#5f5850'
    for (const x of [1 / 3, 2 / 3]) c.fillRect(x * w - 2, 0, 4, h) // slab joints mark the lanes
    for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 3)
    c.globalAlpha = 1
    c.fillStyle = '#3f3b37'; c.fillRect(0, 0, 18, h); c.fillRect(w - 18, 0, 18, h) // open drains
    c.fillStyle = '#7b736a'; for (let y = 0; y < h; y += 32) { c.fillRect(0, y, 18, 22); c.fillRect(w - 18, y + 10, 18, 22) } // drain slabs
  }, 1, 160 / TILE)
  const roadMesh = new T.Mesh(new T.PlaneGeometry(ROAD_W + 1.4, 160), new T.MeshStandardMaterial({ map: road, roughness: .95 }))
  roadMesh.rotation.x = -PI / 2; roadMesh.position.set(0, 0, -60); g.add(roadMesh)
  return g
}

// Far skyline at the end of the galli, riding with the camera.
export function makeSky(scene) {
  const g = new T.Group(); scene.add(g)
  for (let i = 0; i < 26; i++) {
    const x = (i - 13) * 7 + rand() * 3, h = 12 + rand() * 30
    box(g, [0xcab8a0, 0xbfae98, 0xd6c4ab, 0xb3a28d][i % 4], x, h / 2 - 2, -150 - rand() * 20, 6 + rand() * 4, h, 6)
  }
  for (let i = 0; i < 6; i++) blob(g, 0xfff3e0, rand() * 160 - 80, 40 + rand() * 12, -140, 9, 2, 3)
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
export function makeChunk(s, k) {
  const root = new T.Group(), p = group(root), b = group(root)
  let zc = 0
  while (zc > -CHUNK + 2) {
    const len = Math.min(6 + Math.floor(rand() * 4), CHUNK + zc)
    building(b, s, zc, len, wallColors[Math.floor(rand() * wallColors.length)], rand() < .55)
    zc -= len
  }
  if (s > 0) wires(p, -4)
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
  return root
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

// ---------- the building gate where Lalu is tied (start of the story, z +2..+26) ----------
export function makeHome(scene) {
  const g = group(scene)
  blob(g, 0x9c958c, 0, -.01, 15, 6, .02, 14)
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
