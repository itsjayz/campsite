import test from 'node:test'
import assert from 'node:assert/strict'
import { Raster } from './src/raster.ts'
import { brush } from './src/pixels.ts'

const at = (r: Raster, x: number, y: number) => {
  const p = r.pixels[y * r.width + x]
  return [p & 255, (p >>> 8) & 255, (p >>> 16) & 255, p >>> 24]
}
test('raster paints opaque pixels exactly and crops to its edges', () => {
  const r = new Raster(4, 3)
  r.translate(1, 1)
  brush(r).dot(-9, 0, '10a0f0', 11, 9)
  assert.deepEqual(at(r, 0, 1), [16, 160, 240, 255])
  assert.deepEqual(at(r, 3, 1), [0, 0, 0, 0])
  assert.deepEqual(at(r, 0, 0), [0, 0, 0, 0])
  brush(r).dot(NaN, 0, 'ffffff')
  brush(r).dot(2, 1, '010203', -2)
  assert.deepEqual(at(r, 1, 2), [1, 2, 3, 255])
})
test('raster blends translucent ink with global alpha and restores state', () => {
  const r = new Raster(2, 1)
  brush(r).dot(0, 0, '000000', 2)
  r.save()
  r.globalAlpha = 0.5
  brush(r).dot(0, 0, 'ffffff80')
  r.restore()
  assert.ok(Math.abs(at(r, 0, 0)[0] - 64) <= 1)
  assert.equal(at(r, 0, 0)[3], 255)
  assert.equal(r.globalAlpha, 1)
})
test('raster clip keeps the inside, softens its edge and is undone', () => {
  const r = new Raster(8, 4)
  r.save()
  r.beginPath()
  for (const [x, y] of [
    [1.5, 1],
    [6, 1],
    [6, 3],
    [1.5, 3],
  ])
    r.lineTo(x, y)
  r.closePath()
  r.clip()
  r.color('ffffff')
  r.fillRect(0, 0, 8, 4)
  assert.equal(at(r, 3, 0)[3], 0)
  assert.equal(at(r, 0, 1)[3], 0)
  assert.equal(at(r, 1, 1)[3], 128)
  assert.equal(at(r, 2, 1)[3], 255)
  assert.equal(at(r, 6, 2)[3], 0)
  r.restore()
  r.fillRect(0, 0, 8, 1)
  assert.deepEqual(at(r, 7, 0), [0, 0, 0, 255])
})
