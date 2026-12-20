// All sounds are made in code with Web Audio, so the game stays one offline file.
let ac, master, sfx, music, noiseBuf, timer = null, step = 0, nextAt = 0
let muted = false
try { muted = localStorage.getItem('lalu.mute') === '1' } catch {}
export let tempo = 100 // beats per minute, raised by the game as it gets harder

export function init() {
  if (ac) { ac.resume(); return }
  try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { return }
  master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination)
  sfx = ac.createGain(); sfx.gain.value = .9; sfx.connect(master)
  music = ac.createGain(); music.gain.value = .26; music.connect(master)
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}
export const isMuted = () => muted
export function toggleMute() {
  muted = !muted
  try { localStorage.setItem('lalu.mute', muted ? '1' : '0') } catch {}
  if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ac.currentTime, .05)
  return muted
}
export function setTempo(t) { tempo = t }

function env(g, t, vol, a, dur) {
  g.gain.setValueAtTime(.0001, t)
  g.gain.linearRampToValueAtTime(vol, t + a)
  g.gain.exponentialRampToValueAtTime(.0001, t + dur)
}
function tone(type, f0, f1, dur, vol = .2, when = 0, dest = sfx, attack = .01) {
  if (!ac) return
  const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain()
  o.type = type; o.frequency.setValueAtTime(f0, t)
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  env(g, t, vol, attack, dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02)
  return o
}
function noise(dur, vol, kind = 'bandpass', f0 = 1000, f1 = f0, when = 0, dest = sfx, q = 1) {
  if (!ac) return
  const t = ac.currentTime + when, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain()
  s.buffer = noiseBuf; f.type = kind; f.Q.value = q
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur)
  env(g, t, vol, .005, dur); s.connect(f).connect(g).connect(dest)
  s.start(t, Math.random() * .5); s.stop(t + dur + .02)
}

export const play = {
  moo(long = 1) {
    if (!ac) return
    const t = ac.currentTime, d = .9 * long
    for (const [k, v] of [[1, .16], [2.01, .07], [3, .03]]) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain()
      o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 700
      o.frequency.setValueAtTime(120 * k, t); o.frequency.linearRampToValueAtTime(150 * k, t + d * .25); o.frequency.linearRampToValueAtTime(95 * k, t + d)
      lfo.frequency.value = 6; lg.gain.value = 3 * k; lfo.connect(lg).connect(o.frequency)
      env(g, t, v, .08, d); o.connect(f).connect(g).connect(sfx); o.start(t); lfo.start(t); o.stop(t + d); lfo.stop(t + d)
    }
  },
  snort() { noise(.25, .35, 'bandpass', 500, 300, 0, sfx, 2); noise(.2, .3, 'bandpass', 450, 250, .3, sfx, 2) },
  boing() { tone('sine', 180, 620, .18, .22); tone('triangle', 360, 900, .12, .06) },
  land() { tone('sine', 110, 50, .14, .25); noise(.08, .12, 'lowpass', 600, 200) },
  whoosh() { noise(.16, .14, 'bandpass', 600, 2200, 0, sfx, 1.5) },
  pling(n = 0) { const f = 784 * Math.pow(2, Math.min(n, 14) * 2 / 12); tone('sine', f, f, .16, .14); tone('sine', f * 2, f * 2, .1, .04, .02) },
  crunch() { for (let i = 0; i < 4; i++) noise(.09, .35 - i * .06, 'bandpass', 1400 - i * 200, 400, i * .035, sfx, 1.2); tone('square', 140, 60, .12, .08) },
  thud() { tone('sine', 90, 35, .35, .5); noise(.2, .4, 'lowpass', 900, 150) },
  hay() { noise(.35, .3, 'highpass', 2500, 1200); tone('sine', 120, 60, .15, .2) },
  cluck() { for (let i = 0; i < 3; i++) tone('square', 950 - i * 60, 620, .07, .05, i * .09) },
  splash() { noise(.35, .3, 'highpass', 3000, 700); noise(.25, .2, 'bandpass', 800, 300, .05) },
  chili() { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f * 1.01, .12, .07, i * .06)); noise(.5, .15, 'bandpass', 800, 4000, .2) },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, i > 3 ? .35 : .14, .13, i * .1)) },
  hit() { tone('square', 300, 80, .25, .1); this.thud() },
  caught() { [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f * .97, .3, .15, i * .22)) },
  bell() { for (let i = 0; i < 2; i++) { tone('sine', 2350, 2350, .18, .1, i * .13); tone('sine', 3120, 3120, .14, .05, i * .13) } },
  horn() { tone('square', 415, 415, .28, .06); tone('square', 440, 440, .28, .06); tone('square', 415, 415, .2, .05, .34); tone('square', 440, 440, .2, .05, .34) },
  siren() { for (let i = 0; i < 3; i++) { tone('sine', 650, 1150, .35, .09, i * .7); tone('sine', 1150, 650, .35, .09, i * .7 + .35) } },
  shutter() { noise(.04, .4, 'highpass', 3000, 3000); noise(.05, .3, 'highpass', 2500, 2500, .07) },
  like() { tone('sine', 1320, 1760, .09, .08); tone('sine', 1760, 2200, .09, .06, .06) },
  shout() { noise(.25, .18, 'bandpass', 900, 600, 0, sfx, 3); noise(.2, .15, 'bandpass', 1100, 700, .25, sfx, 3) },
  start() { [392, 523, 659, 784].forEach((f, i) => tone('triangle', f, f, .16, .12, i * .08)) }
}
play.combo = n => [0, 4, 7].forEach((s, i) => { const f = 660 * Math.pow(2, (s + n) / 12); tone('sine', f, f, .12, .1, i * .05) })

// Folk-style loop: dhol (low/high), shaker, and a pentatonic flute-like tune.
const tune = [74, 0, 76, 78, 81, 0, 78, 76, 74, 0, 71, 0, 74, 76, 74, 0,
  78, 0, 81, 83, 81, 0, 78, 76, 78, 0, 76, 0, 74, 0, 0, 0]
const hz = m => 440 * Math.pow(2, (m - 69) / 12)
function schedule() {
  const sixteenth = 60 / tempo / 4
  while (nextAt < ac.currentTime + .15) {
    const w = nextAt - ac.currentTime, s = step % 16
    if (s === 0 || s === 6 || s === 8 || s === 11) tone('sine', 95, 45, .22, .55, w, music)
    if (s === 4 || s === 12) noise(.09, .35, 'bandpass', 1800, 900, w, music, 2)
    if (tempo > 118) noise(.03, .08, 'highpass', 7000, 6000, w, music)
    const n = tune[step % 32]
    if (n && step % 2 === 0) tone('triangle', hz(n), hz(n), sixteenth * 1.8, .09, w, music, .02)
    if (s === 0 && step % 64 === 0) tone('sine', hz(50), hz(50), sixteenth * 14, .12, w, music, .05)
    nextAt += sixteenth; step++
  }
}
export function startMusic() {
  if (!ac || timer) return
  nextAt = ac.currentTime + .05; step = 0
  timer = setInterval(schedule, 40)
}
export function stopMusic() { clearInterval(timer); timer = null }
