// Bangla voice lines. A recorded clip in voices/<key>.mp3 (embedded at build time) wins;
// otherwise the phone's Bangla text-to-speech voice says the line, if it has one.
import clips from './voicepack.js'
import { isMuted } from './audio.js'

export const LINES = {
  escape: ['লালু পালাইছে!', 'গরু পালাইছে রে!'],
  dhor: ['ধর! ধর!', 'ধর ধর ধর!', 'আটকাও আটকাও!'],
  tham: ['লালু থাম!', 'ওই লালু, থাম!'],
  show: ['দেখেন ভাই, আমার কোরবানির গরু!'],
  video: ['ভিডিও কর! ভিডিও কর!'],
  fuchka: ['আমার ফুচকা!', 'হায় হায়, আমার ফুচকা!'],
  cha: ['চা পইড়া গেল!'],
  live: ['হ্যালো ফ্রেন্ডস, আমি এখন লাইভে আছি!', 'লাইক দেন, শেয়ার দেন!'],
  reporter: ['আমরা এখন সরাসরি চলে যাচ্ছি ঘটনাস্থলে!'],
  dalal: ['ভাই, গরু বেচবেন?', 'দাম কত ভাই?'],
  hawker: ['ঝালমুড়ি! ঝালমুড়ি!'],
  police: ['থামো! থামো!'],
  oimia: ['ওই মিয়া, দেইখা চলেন!'],
  caught: ['ধরছি! পাইছি!'],
  pagla: ['লালু পাগল হইয়া গেছে!'],
  bus: ['গাবতলী! গাবতলী! আরিচা!'],
}
let bn = null, busy = false, last = 0
function pickVoice() {
  try {
    const v = speechSynthesis.getVoices()
    bn = v.find(x => /^bn(-|_)BD/i.test(x.lang)) || v.find(x => /^bn/i.test(x.lang)) || null
  } catch { bn = null }
}
try { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice } catch {}
const players = {}
export function hasVoice() { return !!bn || Object.keys(clips).length > 0 }
// key: one of LINES; pitch/rate vary per speaker
export function say(key, { pitch = 1, rate = 1.05, force = false } = {}) {
  if (isMuted()) return
  const now = performance.now()
  if (!force && (busy || now - last < 900)) return
  last = now
  const lines = LINES[key] ?? [key], i = Math.floor(Math.random() * lines.length)
  const clip = clips[key + (i ? '_' + (i + 1) : '')] ?? clips[key]
  if (clip) {
    try {
      const a = players[clip] ??= new Audio(clip)
      a.currentTime = 0; busy = true; a.onended = () => busy = false
      a.play().catch(() => busy = false)
    } catch { busy = false }
    return
  }
  if (!bn) return
  try {
    if (force) speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(lines[i])
    u.voice = bn; u.lang = bn.lang; u.pitch = pitch; u.rate = rate; u.volume = 1
    busy = true; u.onend = u.onerror = () => busy = false
    speechSynthesis.speak(u)
  } catch { busy = false }
}
export function stopVoice() { try { speechSynthesis.cancel() } catch {} busy = false }
