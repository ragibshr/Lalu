// Online leaderboard (Supabase table public.lalu_scores; anyone may read and add, nobody may edit).
// The publishable key is safe to ship: row-level security allows only reading and adding scores.
const URL = 'https://bqmbpdwocdnovnegoifo.supabase.co/rest/v1/lalu_scores'
const KEY = 'sb_publishable_ejKow8Qa3K3fr0ccNpdGFA_gCnyLSbu'
const headers = { apikey: KEY, 'Content-Type': 'application/json' }

export async function topScores(n = 10) {
  const r = await fetch(`${URL}?select=name,score,dist,area&order=score.desc&limit=${n}`, { headers })
  if (!r.ok) throw new Error('leaderboard ' + r.status)
  return r.json()
}
export async function submitScore(name, score, dist, area) {
  const r = await fetch(URL, {
    method: 'POST', headers: { ...headers, Prefer: 'return=minimal' },
    body: JSON.stringify({ name: String(name).trim().slice(0, 20), score: Math.floor(score), dist: Math.floor(dist), area })
  })
  if (!r.ok) throw new Error('submit ' + r.status)
}
