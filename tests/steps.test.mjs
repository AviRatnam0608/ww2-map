// node --test tests/   (Node 24 reads the TypeScript directly)
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { STEPS } from '../src/story/steps.ts'

const DATA = new URL('../public/data/', import.meta.url)
const parts = readdirSync(DATA).filter((f) => f.startsWith('control-')).sort().map((f) => JSON.parse(readFileSync(new URL(f, DATA))))
const control = { steps: parts[0].steps, features: parts.flatMap((p) => p.features) }
const inRing = ([x, y], r) => { let h = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) h = !h; return h }
const holder = (at, i) => control.features.find((f) => f.properties.steps.includes(i) && (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).some((p) => p.reduce((h, r) => h !== inRing(at, r), false)))?.properties

test('steps run in date order, with ids, text and sources', () => {
  assert.equal(new Set(STEPS.map((s) => s.id)).size, STEPS.length)
  const d = STEPS.map((s) => Date.parse(s.date + ' UTC'))
  assert.deepEqual(d, [...d].sort((a, b) => a - b))
  for (const s of STEPS) {
    assert.ok(s.sources.length && s.body.length, s.id)
    assert.ok(control.steps.includes(s.state), `${s.id}: no map state ${s.state}`)
    assert.equal(new Date(s.date + ' UTC').toISOString().slice(0, 10), s.state, `${s.id}: date and map state differ`)
  }
})
for (const s of STEPS) for (const a of s.armies) test(`${s.state} ${a.name} stands on its own side's ground`, () => {
  const h = holder(a.at, control.steps.indexOf(s.state)); assert.equal(h?.side, a.side, `on ${h?.name} (${h?.side})`)
})

test('every photo exists and has a caption, credit and source page', () => {
  for (const s of STEPS) for (const p of [...(s.photos ?? []), ...(s.marks ?? []).flatMap((m) => m.photo ?? [])]) {
    assert.ok(existsSync(new URL(`../public/photos/${p.file}.jpg`, import.meta.url)), p.file)
    if (!p.file.startsWith('wall-')) assert.ok(existsSync(new URL(`../public/photos/small/${p.file}.webp`, import.meta.url)), `${p.file}: run pipeline/photos.py`)
    assert.ok(p.alt && p.caption && p.credit && p.page, p.file)
  }
})
for (const s of STEPS) (s.attacks ?? []).forEach((t, i) => test(`${s.state} attack ${i + 1} (${t.side}) sets out from its own side's ground`, () => {
  const h = holder(t.path[0], control.steps.indexOf(s.state))
  if (t.sea) return assert.equal(h, undefined, `starts on land: ${h?.name}`)
  assert.equal(h?.side, t.side, `starts on ${h?.name} (${h?.side})`)
}))
for (const s of STEPS) for (const v of s.fleet?.inshore ? [] : s.fleet?.ships ?? []) test(`${s.state} ${v.name} is at sea`, () => {
  assert.equal(holder(v.at, control.steps.indexOf(s.state)), undefined)
})
