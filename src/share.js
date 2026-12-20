// Draws the "দৈনিক লালু বার্তা" front page as a picture and shares it (or downloads / copies text).
export function newspaperImage({ head, views, stats, area }) {
  const W = 1080, H = 1080, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  g.fillStyle = '#f6efdf'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#2a2420'; g.textAlign = 'center'
  g.font = '900 96px sans-serif'; g.fillText('দৈনিক লালু বার্তা', W / 2, 130)
  g.font = '600 30px sans-serif'; g.fillText('ঈদ বিশেষ সংখ্যা  •  ঢাকা', W / 2, 180)
  g.fillRect(60, 205, W - 120, 6); g.fillRect(60, 218, W - 120, 2)
  // headline, wrapped
  g.font = '800 64px sans-serif'
  const words = head.split(' '), lines = []; let line = ''
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 160) { lines.push(line); line = w } else line = t }
  lines.push(line)
  lines.slice(0, 4).forEach((l, i) => g.fillText(l, W / 2, 310 + i * 80))
  // a "photo": red bull silhouette running in a lane
  const y0 = 330 + Math.min(4, lines.length) * 80
  g.fillStyle = '#e4dcc8'; g.fillRect(140, y0, W - 280, 330)
  g.fillStyle = '#b8381b'
  g.beginPath(); g.ellipse(W / 2, y0 + 170, 170, 80, 0, 0, 7); g.fill()
  g.beginPath(); g.ellipse(W / 2 + 180, y0 + 120, 70, 60, -.3, 0, 7); g.fill()
  g.fillStyle = '#ffcf91'; g.beginPath(); g.moveTo(W / 2 + 170, y0 + 70); g.lineTo(W / 2 + 140, y0 + 20); g.lineTo(W / 2 + 190, y0 + 65); g.fill()
  g.beginPath(); g.moveTo(W / 2 + 220, y0 + 75); g.lineTo(W / 2 + 250, y0 + 25); g.lineTo(W / 2 + 235, y0 + 80); g.fill()
  g.fillStyle = '#8a2a14'; for (const dx of [-120, -60, 60, 120]) g.fillRect(W / 2 + dx - 15, y0 + 220, 30, 90)
  g.fillStyle = '#2a2420'; g.font = 'italic 600 28px sans-serif'; g.fillText(`ছবি: ${area}-এর গলিতে লালু`, W / 2, y0 + 370)
  g.font = '800 72px sans-serif'; g.fillStyle = '#b3261e'; g.fillText('👁 ' + views + ' ভিউ', W / 2, y0 + 460)
  g.font = '600 36px sans-serif'; g.fillStyle = '#3a332c'; g.fillText(stats, W / 2, y0 + 520)
  g.font = '700 34px sans-serif'; g.fillStyle = '#2a2420'; g.fillText('তুমি কত দূর যেতে পারো? খেলো: লালু পালাচ্ছে!', W / 2, H - 50)
  return c
}
export async function shareImage(canvas, text, url) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'))
  const file = new File([blob], 'lalu.png', { type: 'image/png' })
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text, url }); return 'shared' }
    if (navigator.share) { await navigator.share({ text, url }); return 'shared' }
  } catch (e) { if (e?.name === 'AbortError') return 'cancelled' }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lalu.png'; document.body.append(a); a.click(); a.remove()
  } catch {}
  try { await navigator.clipboard.writeText(text + (url ? ' ' + url : '')); return 'copied' } catch {}
  return 'none'
}
