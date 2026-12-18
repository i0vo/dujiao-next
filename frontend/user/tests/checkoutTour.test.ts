import assert from 'node:assert/strict'
import test from 'node:test'
import { canAutoStartCheckoutTour, CHECKOUT_TOUR_INTERVAL, placeCheckoutTour } from '../src/utils/checkoutTour.ts'

test('automatic tour waits four hours between starts', () => {
  const started = 1_800_000_000_000
  assert.equal(canAutoStartCheckoutTour(0, started), true)
  assert.equal(canAutoStartCheckoutTour(started, started + CHECKOUT_TOUR_INTERVAL - 1), false)
  assert.equal(canAutoStartCheckoutTour(started, started + CHECKOUT_TOUR_INTERVAL), true)
  assert.equal(canAutoStartCheckoutTour(Number.NaN, started), true)
})

test('tour stays within a 375px phone viewport', () => {
  const box = placeCheckoutTour({ top: 200, bottom: 300, left: 280, right: 360 }, { width: 375, height: 667 }, 220)
  assert.ok(box.left >= 16)
  assert.ok(box.left + box.width <= 359)
  assert.ok(box.top >= 16)
  assert.ok(box.top + 220 <= 651)
})

test('tour appears above a payment button near the viewport bottom', () => {
  const box = placeCheckoutTour({ top: 600, bottom: 644, left: 900, right: 1200 }, { width: 1366, height: 768 }, 240)
  assert.equal(box.top, 348)
})

test('tour clamps tall highlights on a short viewport', () => {
  const box = placeCheckoutTour({ top: 90, bottom: 500, left: 16, right: 304 }, { width: 320, height: 568 }, 240)
  assert.equal(box.width, 288)
  assert.equal(box.top, 312)
  assert.equal(box.left, 16)
})

test('welcome step is centered without a target', () => {
  const box = placeCheckoutTour(null, { width: 1366, height: 900 }, 240)
  assert.equal(box.side, 'center')
  assert.equal(box.left, 515)
  assert.equal(box.top, 330)
})

test('requested right placement anchors beside a desktop target', () => {
  const box = placeCheckoutTour({ top: 150, bottom: 450, left: 48, right: 750 }, { width: 1366, height: 900 }, 240, 'right')
  assert.equal(box.side, 'right')
  assert.equal(box.left, 762)
  assert.equal(box.top, 180)
})

test('right placement falls back on phones without clipping', () => {
  const box = placeCheckoutTour({ top: 100, bottom: 400, left: 16, right: 359 }, { width: 375, height: 812 }, 240, 'right')
  assert.equal(box.side, 'bottom')
  assert.ok(box.left + box.width <= 359)
  assert.ok(box.top + 240 <= 796)
})

test('welcome remains inside a short landscape viewport', () => {
  const box = placeCheckoutTour(null, { width: 667, height: 320 }, 360)
  assert.equal(box.top, 16)
  assert.equal(box.side, 'center')
})
