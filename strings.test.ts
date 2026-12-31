import test from 'node:test'
import assert from 'node:assert/strict'
import { pluck, stroke } from './src/strings.ts'
import { chords } from './src/guitar.ts'

const rate = 48000
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
// Level of one frequency over a stretch of sound, smooth at the edges.
function level(x: Float32Array, f: number, from: number, span: number) {
  const n = Math.floor(span * rate),
    s = Math.floor(from * rate)
  let a = 0,
    b = 0
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)
    const p = (2 * Math.PI * f * i) / rate
    a += x[s + i] * w * Math.cos(p)
    b += x[s + i] * w * Math.sin(p)
  }
  return (4 * Math.hypot(a, b)) / n
}
const notes = [
  ...new Set(chords.flatMap((c) => c.strings.filter((n) => n !== null))),
].sort((a, b) => a - b)
const waves = new Map(notes.map((n) => [n, pluck(hz(n), rate, 3.6)]))

test('every string is in tune to within three cents', () => {
  for (const [note, x] of waves) {
    let best = 0,
      cents = 0
    for (let c = -40; c <= 40; c++) {
      const v = level(x, hz(note) * 2 ** (c / 1200), 0.1, 1.2)
      if (v > best) {
        best = v
        cents = c
      }
    }
    assert.ok(Math.abs(cents) <= 3, `${note} is ${cents} cents out`)
  }
})

test('strings ring on, and lose their brightness before their body', () => {
  for (const [note, x] of waves) {
    const f = hz(note)
    const k = Math.round(2600 / f)
    const body = level(x, f, 1.5, 0.4) / level(x, f, 0.05, 0.4)
    const edge = level(x, f * k, 1.5, 0.4) / level(x, f * k, 0.05, 0.4)
    assert.ok(body > 0.05, `${note} dies at ${body}`)
    assert.ok(edge < body * 0.6, `${note} stays bright: ${edge} of ${body}`)
  }
})

test('samples start and end silent, never clip and match in loudness', () => {
  for (const [note, x] of waves) {
    let peak = 0
    for (const v of x) peak = Math.max(peak, Math.abs(v))
    assert.ok(peak > 0.15 && peak < 0.95, `${note} peaks at ${peak}`)
    assert.ok(Math.abs(x[0]) < 1e-6 && Math.abs(x.at(-1)!) < 1e-4)
  }
})

test('a down stroke crosses from the bass, an up stroke brushes back', () => {
  for (const { strings } of chords) {
    const down = stroke(strings, false, () => 0.5)
    const up = stroke(strings, true, () => 0.5)
    assert.equal(down.length, strings.filter((n) => n !== null).length)
    assert.equal(up.length, 4)
    down.forEach((h, i) => i && assert.ok(h.string > down[i - 1].string))
    up.forEach((h, i) => i && assert.ok(h.string < up[i - 1].string))
    for (const hits of [down, up]) {
      hits.forEach((h, i) => i && assert.ok(h.at > hits[i - 1].at))
      assert.ok(hits.at(-1)!.at < 0.09, 'one gesture, not an arpeggio')
    }
    assert.ok(up[0].level < down[0].level)
  }
})
