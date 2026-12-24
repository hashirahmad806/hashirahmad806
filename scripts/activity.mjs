// Draws the activity panel (totals, streaks, last 30 days) from GitHub's own contribution calendar.
// Usage: GITHUB_TOKEN=... node scripts/activity.mjs <user> <output.svg>
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const [user, out] = process.argv.slice(2)
const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{
  totalContributions weeks{contributionDays{date contributionCount}}}}}}`
const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query, variables: { login: user } }),
})
const body = await res.json()
if (!res.ok || body.errors) throw new Error(`GitHub API failed: ${res.status} ${JSON.stringify(body.errors ?? body)}`)

const calendar = body.data.user.contributionsCollection.contributionCalendar
const days = calendar.weeks.flatMap((w) => w.contributionDays)

export function streaks(counts) {
  let longest = 0
  let run = 0
  for (const c of counts) longest = Math.max(longest, (run = c > 0 ? run + 1 : 0))
  // A day that isn't over yet doesn't break the streak.
  const settled = counts.at(-1) === 0 ? counts.slice(0, -1) : counts
  let current = 0
  while (current < settled.length && settled[settled.length - 1 - current] > 0) current++
  return { longest, current }
}

const { longest, current } = streaks(days.map((d) => d.contributionCount))
const activeDays = days.filter((d) => d.contributionCount > 0).length
const recent = days.slice(-30)
const max = Math.max(1, ...recent.map((d) => d.contributionCount))
const label = (d) => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const plural = (n) => `${n} ${n === 1 ? 'day' : 'days'}`

const stats = [
  [calendar.totalContributions, 'contributions in the last year'],
  [plural(current), 'current streak'],
  [plural(longest), 'longest streak in the last year'],
  [plural(activeDays), 'active in the last year'],
]
const statText = stats.map(([v, l], i) =>
  `<text x="${32 + i * 208}" y="58" class="v">${v}</text><text x="${32 + i * 208}" y="80" class="l">${l}</text>`).join('')
const bars = recent.map((d, i) => {
  const h = d.contributionCount ? Math.max(5, Math.sqrt(d.contributionCount / max) * 96) : 2
  return `<rect class="b" style="animation-delay:${i * 40}ms" x="${(32 + i * 27.3).toFixed(1)}" y="${(236 - h).toFixed(1)}" width="19" height="${h.toFixed(1)}" rx="2" fill="${d.contributionCount ? '#f0b04f' : '#3b5a5d'}"><title>${label(d.date)}: ${d.contributionCount}</title></rect>`
}).join('')

const summary = stats.map((s) => s.reverse().join(': ')).join(', ')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 276" role="img" aria-label="${summary}">
<style>
text{font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif}
.v{font-size:27px;font-weight:700;fill:#fbf5e9}.l{font-size:12.5px;fill:#a9c0bf}
.b{transform-box:fill-box;transform-origin:bottom;animation:grow .7s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes grow{from{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){.b{animation:none}}
</style>
<rect width="880" height="276" rx="10" fill="#12302f"/>
${statText}
<text x="32" y="122" class="l">Daily contributions, last 30 days</text>
${bars}
<text x="32" y="260" class="l">${label(recent[0].date)}</text>
<text x="843" y="260" class="l" text-anchor="end">${label(recent.at(-1).date)}</text>
</svg>
`)
console.log(summary)
