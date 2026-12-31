import test from 'node:test'
import assert from 'node:assert/strict'
import { fitted } from './src/layout.ts'

test('a phone gets a landscape stage however it is held', () => {
  for (const [w, h] of [
    [844, 390],
    [932, 430],
    [667, 375],
    [780, 360],
  ]) {
    const flat = fitted(w, h),
      upright = fitted(h, w)
    assert.equal(flat.turned, false)
    assert.equal(upright.turned, true)
    assert.deepEqual(upright.box, flat.box)
    assert.deepEqual(upright.canvas, flat.canvas)
    // Edge to edge, without bars.
    assert.deepEqual(flat.canvas, flat.box)
    assert.equal(flat.stage.height, 720)
    assert.equal(flat.stage.width % 2, 0)
  }
})
test('tablets and extreme shapes keep the picture inside the screen', () => {
  for (const [w, h] of [
    [1024, 768],
    [1180, 820],
    [1200, 360],
    [320, 200],
  ]) {
    const { canvas, box, stage } = fitted(w, h)
    assert.ok(canvas.w <= box.w && canvas.h <= box.h)
    assert.ok(stage.width >= 1280 && stage.width <= 1872)
    assert.ok(Math.abs(canvas.w / canvas.h - stage.width / 720) < 0.02)
  }
})
