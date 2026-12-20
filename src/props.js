import * as T from 'three'
import { group, mesh, box, blob, oval, compact, sign } from './util.js'
const { sin, cos, PI } = Math
// Obstacles and pick-ups for the Dhaka galli. All built facing the player (who comes from +z).
// Templates are built once and cloned (clones share geometry and materials).

function wheel(p, x, y, z, r, col = 0x262033) {
  const w = mesh(p, new T.TorusGeometry(r, .06, 6, 18), col, x, y, z); w.rotation.y = PI / 2
  for (let k = 0; k < 3; k++) box(p, 0xb5b5bd, x, y, z, .025, r * 1.9, .025).rotation.x = k * PI / 3
}
// ফুচকার গাড়ি — jump it or headbutt it (fuchka balls fly)
function fuchka() {
  const o = new T.Group()
  box(o, 0x8a5a2b, 0, .75, 0, 1.6, .12, 1.1)
  for (const s of [-1, 1]) wheel(o, s * .82, .42, .1, .4)
  box(o, 0xffffff, 0, .78, .56, 1.5, .25, .04)
  const glass = box(o, 0xbfe6ff, 0, 1.12, 0, 1.3, .6, .8); glass.material.transparent = true; glass.material.opacity = .45
  for (let i = 0; i < 14; i++) oval(o, 0xe9c27a, -.45 + (i % 5) * .22, .92 + Math.floor(i / 5) * .17, -.2 + (i % 3) * .2, .1, .09, .1)
  for (const s of [-1, 1]) box(o, 0x5a3a1c, s * .7, 1.7, -.4, .05, 1.3, .05)
  box(o, 0xd8342c, 0, 2.35, -.4, 1.7, .06, 1.0).rotation.x = .12
  mesh(o, new T.CylinderGeometry(.22, .18, .25, 10), 0x8a8f96, .45, 1.55, .1) // tamarind water pot
  return o
}
// চায়ের দোকানের বেঞ্চ — low, jump it
function bench() {
  const o = new T.Group()
  box(o, 0x7a4a26, 0, .55, 0, 2.0, .09, .55)
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(o, 0x5a361b, a * .85, .27, b * .2, .08, .55, .08)
  for (let i = 0; i < 5; i++) {
    mesh(o, new T.CylinderGeometry(.06, .045, .12, 8), 0xfaf5ea, -.7 + i * .35, .66, (i % 2) * .12 - .06)
    mesh(o, new T.CylinderGeometry(.05, .05, .02, 8), 0x9b5b2a, -.7 + i * .35, .72, (i % 2) * .12 - .06)
  }
  mesh(o, new T.CylinderGeometry(.13, .16, .26, 8), 0xb0b0b0, .75, .73, 0)
  return o
}
// রাস্তা খোঁড়াখুঁড়ি — striped barrier with a dirt heap, jump it
function digging() {
  const o = new T.Group()
  for (let i = 0; i < 6; i++) box(o, i % 2 ? 0xffffff : 0xe8302e, -.95 + i * .38, .85, 0, .38, .28, .06)
  for (const s of [-1, 1]) { box(o, 0x333333, s * 1.0, .45, 0, .08, .9, .08); box(o, 0x333333, s * 1.0, .02, 0, .1, .04, .5) }
  blob(o, 0x7a5a3a, 0, .2, -.7, 1.0, .35, .5)
  mesh(o, new T.ConeGeometry(.18, .5, 8), 0xff7a1a, .8, .25, .3)
  return o
}
// রিকশা — tall, go around it
function rickshaw() {
  const o = new T.Group()
  for (const s of [-1, 1]) wheel(o, s * .62, .55, .55, .55)
  wheel(o, 0, .5, -1.05, .5)
  box(o, 0x3a3a44, 0, .75, -.25, .06, .06, 1.6)
  box(o, 0x1f6fc9, 0, .95, .45, 1.2, .5, .7) // seat box
  box(o, 0xd8342c, 0, 1.25, .45, 1.1, .12, .62) // cushion
  const hood = mesh(o, new T.SphereGeometry(.7, 12, 8, 0, PI * 2, 0, PI / 2), 0x1a1a1a, 0, 1.4, .75); hood.scale.set(.85, 1, .9)
  for (let i = 0; i < 5; i++) box(o, [0xffd23c, 0xff4f6d, 0x23b58a, 0x4f8bff, 0xff8a1f][i], -.5 + i * .25, .95, .82, .22, .42, .03) // painted back panel
  box(o, 0x8a8a95, 0, 1.15, -1.0, .06, .9, .06)
  box(o, 0xb5b5bd, 0, 1.6, -1.0, .8, .05, .05)
  box(o, 0x6b4a2e, 0, 1.05, -.6, .35, .08, .3) // driver seat
  for (let i = 0; i < 6; i++) mesh(o, new T.ConeGeometry(.05, .2, 4), [0xff4f6d, 0xffd23c, 0x23b58a][i % 3], -.6 + i * .24, 1.05, 1.18)
  return o
}
// সিএনজি — green auto-rickshaw
function cng() {
  const o = new T.Group()
  const body = oval(o, 0x1f9a4a, 0, 1.0, 0, .75, .75, 1.3)
  box(o, 0x1a1a1a, 0, 1.75, .15, 1.4, .08, 2.1)
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(o, 0x2a2a2a, s * .68, 1.4, -.6 + k * .45, .04, .7, .04) // cage
  box(o, 0xbfe6ff, 0, 1.3, -1.0, .9, .45, .06)
  for (const s of [-1, 1]) wheel(o, s * .62, .32, .55, .3, 0x111111)
  wheel(o, 0, .32, -1.0, .3, 0x111111)
  mesh(o, new T.CylinderGeometry(.09, .09, .05, 10), 0xfff3b0, 0, .9, -1.32).rotation.x = PI / 2
  return o
}
// পুলিশের পিকআপ — siren lights flash red and blue
function police() {
  const o = new T.Group()
  box(o, 0x1d3f7a, 0, .85, 0, 1.9, .7, 3.4)
  box(o, 0x1d3f7a, 0, 1.55, -.55, 1.8, .75, 1.3)
  box(o, 0xbfe6ff, 0, 1.6, -1.22, 1.6, .55, .05)
  box(o, 0xffffff, 0, .9, -1.71, 1.9, .2, .03)
  for (const s of [-1, 1]) { mesh(o, new T.CylinderGeometry(.36, .36, .25, 14), 0x111111, s * .95, .38, -1.1).rotation.z = PI / 2; mesh(o, new T.CylinderGeometry(.36, .36, .25, 14), 0x111111, s * .95, .38, 1.1).rotation.z = PI / 2 }
  for (const s of [-1, 1]) { const l = mesh(o, new T.CylinderGeometry(.1, .1, .05, 10), 0xfff3b0, s * .7, .95, -1.72); l.rotation.x = PI / 2; l.material.emissive.set(0xfff3b0) }
  const red = box(o, 0xff2020, -.35, 2.0, -.55, .55, .18, .3), blue = box(o, 0x2050ff, .35, 2.0, -.55, .55, .18, .3)
  o.userData.lights = [red, blue]
  const sg = sign(o, 'পুলিশ', '#1d3f7a', 0, 1.25, -1.735, 1.3, .32); sg.rotation.y = PI
  sign(o, 'পুলিশ', '#1d3f7a', 0, 1.6, -1.255, 1.1, .28).rotation.y = PI
  return o
}
function bird(body, head, beak) {
  const o = new T.Group(), b = new T.Group(); o.add(b)
  oval(b, body, 0, .3, 0, .18, .16, .28)
  oval(b, head, 0, .48, -.16, .11, .12, .11)
  mesh(b, new T.ConeGeometry(.035, .14, 4), beak, 0, .47, -.3).rotation.x = -PI / 2
  box(b, body, 0, .32, .3, .12, .04, .22).rotation.x = .4 // tail
  for (const s of [-1, 1]) {
    oval(b, 0xffffff, s * .06, .52, -.24, .02, .02, .02)
    box(b, 0x333333, s * .06, .08, 0, .025, .16, .025)
    const w = group(b, s * .17, .34, 0); oval(w, body, s * .04, 0, 0, .05, .1, .2); o.userData['w' + s] = 1
  }
  return o
}
// কাঁঠাল পাতা — Lalu's favourite snack
function leaves() {
  const o = new T.Group()
  box(o, 0x7a4a26, 0, -.1, 0, .05, .7, .05)
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * PI * 2
    const l = oval(o, i % 2 ? 0x2e8b3e : 0x3fae4a, cos(a) * .18, .15 + (i % 3) * .05, sin(a) * .18, .09, .26, .03)
    l.rotation.set(sin(a) * .5, a, cos(a) * .5)
  }
  return o
}
// কাঁচা মরিচ — eat it and Lalu goes wild
function chili() {
  const o = new T.Group()
  const c = mesh(o, new T.ConeGeometry(.16, .95, 8), 0x2fc23a, 0, 0, 0); c.rotation.z = PI * .85
  c.material.emissive.set(0x0f6a10)
  mesh(o, new T.CylinderGeometry(.06, .1, .14, 6), 0x1d6e1d, .12, .46, 0).rotation.z = -.4
  return o
}
function puddle() {
  const o = new T.Group()
  blob(o, 0x5c5349, 0, .01, 0, 1.0, .02, 1.3)
  const b = blob(o, 0x6a8796, .1, .03, .1, .75, .02, .95); b.material.roughness = .1; b.material.metalness = .3
  return o
}
// ময়লার গাড়ি — hand-pushed garbage van, go around it
function garbage() {
  const o = new T.Group()
  box(o, 0x2e7d4f, 0, .9, 0, 1.6, .9, 2.2)
  box(o, 0xf2c230, 0, .9, -1.11, 1.62, .25, .02)
  for (let i = 0; i < 9; i++) blob(o, [0x3b3a36, 0x5b4a3a, 0x6f8a3a, 0xdedede, 0x2a5fa8][i % 5], (i % 3 - 1) * .45, 1.45 + (i > 5 ? .3 : 0), (Math.floor(i / 3) - 1) * .6, .35, .3, .35)
  for (const s of [-1, 1]) wheel(o, s * .82, .38, .5, .38)
  wheel(o, 0, .3, -1.1, .3)
  return o
}
// লেগুনা — small blue-white tempo
function legun() {
  const o = new T.Group()
  box(o, 0xffffff, 0, 1.15, .3, 1.6, 1.3, 2.4)
  box(o, 0x2a6fd6, 0, .7, .3, 1.62, .4, 2.42)
  box(o, 0x2a6fd6, 0, 1.0, -1.2, 1.5, 1.0, .8)
  box(o, 0xbfe6ff, 0, 1.35, -1.61, 1.3, .45, .03)
  for (const s of [-1, 1]) { wheel(o, s * .78, .35, .9, .32, 0x111111); wheel(o, s * .78, .35, -1.1, .32, 0x111111) }
  return o
}
// লোকাল বাস — long, colourful, coming at you on the highway
function bus() {
  const o = new T.Group()
  box(o, 0xd8342c, 0, 1.75, 0, 2.2, 2.6, 8)
  box(o, 0x1f8a4c, 0, .75, 0, 2.22, .5, 8.02)
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(o, 0xbfe6ff, s * 1.11, 2.25, -3 + i * 1.2, .03, .8, 1)
  box(o, 0xbfe6ff, 0, 2.2, -4.01, 2, 1.1, .03)
  box(o, 0xffe14d, 0, 1.25, -4.02, 1.6, .3, .02)
  for (const s of [-1, 1]) { mesh(o, new T.CylinderGeometry(.45, .45, .3, 14), 0x111111, s * 1.05, .45, -2.6).rotation.z = PI / 2; mesh(o, new T.CylinderGeometry(.45, .45, .3, 14), 0x111111, s * 1.05, .45, 2.6).rotation.z = PI / 2 }
  for (let i = 0; i < 4; i++) blob(o, 0x5a4a3a, -.6 + i * .4, 3.2, 1 + (i % 2), .3, .2, .4) // luggage on the roof
  const sg = sign(o, 'গাবতলী - আরিচা', '#1f8a4c', 0, 3.25, -4.03, 1.9, .42); sg.rotation.y = PI
  return o
}
// ট্রাক — painted Bangladeshi truck art
function truck() {
  const o = new T.Group()
  box(o, 0xff8a1f, 0, 1.45, -2.6, 2.2, 1.9, 1.6)
  box(o, 0xbfe6ff, 0, 1.85, -3.41, 1.9, .7, .03)
  for (let i = 0; i < 6; i++) box(o, [0xff4f6d, 0xffd23c, 0x23b58a, 0x4f8bff, 0xffffff, 0xff4f6d][i], -.9 + i * .36, 1.05, -3.42, .3, .35, .02)
  box(o, 0x8a5a2b, 0, 1.9, 1, 2.3, 2.2, 5.2)
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(o, [0xffd23c, 0x23b58a, 0xff4f6d, 0x4f8bff, 0xffffff][i], s * 1.16, 2.2, -1.2 + i * 1.1, .03, .6, .7)
  for (const s of [-1, 1]) for (const zz of [-2.6, .2, 2.4]) mesh(o, new T.CylinderGeometry(.5, .5, .35, 14), 0x111111, s * 1.05, .5, zz).rotation.z = PI / 2
  const sg = sign(o, 'আল্লাহর দান', '#1c4f86', 0, 2.55, -3.43, 1.6, .38); sg.rotation.y = PI
  return o
}
// খড়ের গাদা (haat) — jump it
function hay() {
  const o = new T.Group()
  for (let i = 0; i < 4; i++) box(o, [0xdb8d20, 0xffbe36, 0xf8ac25, 0xe6a02b][i], 0, .11 + i * .2, 0, 2.0 - i * .05, .205, 1.0)
  for (const s of [-1, 1]) box(o, 0x84552a, s * .6, .42, 0, .1, .86, 1.05)
  for (let i = 0; i < 9; i++) mesh(o, new T.ConeGeometry(.05, .35, 3), 0xffd25a, -.9 + i * .22, .86, (i % 3 - 1) * .3).rotation.z = (i % 2 - .5) * .9
  return o
}
// চালের বস্তা (ghat) — jump it or headbutt it (rice spills)
function sacks() {
  const o = new T.Group()
  for (let i = 0; i < 5; i++) { const b = blob(o, [0xc9a66b, 0xd8b47a, 0xbf9a5e][i % 3], (i % 3 - 1) * .62, .3 + (i > 2 ? .5 : 0), (i > 2 ? .1 : 0), .36, .3, .45); b.rotation.y = i }
  return o
}
// ছাগল — crosses the road in a little herd; low enough to jump
function goat(col) {
  const o = new T.Group(), b = new T.Group(); o.add(b)
  oval(b, col, 0, .55, 0, .22, .2, .38)
  oval(b, col, 0, .78, -.38, .12, .13, .16)
  for (const s of [-1, 1]) { mesh(b, new T.ConeGeometry(.03, .16, 4), 0x6b5a4a, s * .06, .95, -.36).rotation.x = .5; oval(b, col, s * .12, .78, -.32, .1, .03, .05); oval(b, 0x111111, s * .07, .82, -.5, .02, .02, .02) }
  oval(b, 0xe0d6c4, 0, .62, -.55, .02, .06, .02)
  const legs = []
  for (const a of [-1, 1]) for (const s of [-1, 1]) { const l = group(b, s * .12, .4, a * .25); box(l, col, 0, -.18, 0, .06, .4, .06); legs.push(l) }
  o.userData.legs = legs
  return o
}
const templates = {}
const tpl = (k, make) => (templates[k] ??= make()).clone()
export const makers = {
  fuchka: () => tpl('fuchka', fuchka),
  bench: () => tpl('bench', bench),
  dig: () => tpl('dig', digging),
  rickshaw: () => tpl('rickshaw', () => { const o = rickshaw(); return o }),
  cng: () => tpl('cng', cng),
  police: () => { const o = tpl('police', police); o.userData.lights = [o.children.find(c => c.material?.color?.getHex() === 0xff2020), o.children.find(c => c.material?.color?.getHex() === 0x2050ff)]; return o },
  leaves: () => tpl('leaves', () => { const g = leaves(); compact(g); return g }),
  chili: () => tpl('chili', chili),
  garbage: () => tpl('garbage', garbage),
  legun: () => tpl('legun', legun),
  bus: () => tpl('bus', bus),
  truck: () => tpl('truck', truck),
  hay: () => tpl('hay', hay),
  sacks: () => tpl('sacks', sacks),
  goat: () => { const t = Math.random() < .5 ? (templates.goatW ??= goat(0xf3efe6)) : (templates.goatB ??= goat(0x2a2522)); const o = t.clone(); o.userData.legs = o.children[0].children.filter(c => c.isGroup); return o },
  puddle: () => tpl('puddle', puddle),
  crow: () => { const o = tpl('crow', () => bird(0x1b1b1f, 0x55565c, 0x111111)); o.userData.wings = o.children[0].children.filter(c => c.isGroup); return o },
}
