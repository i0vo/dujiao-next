import assert from 'node:assert/strict'
import test from 'node:test'
import { selectCardSecret } from '../src/utils/cardSelection.ts'

test('selection grows to two and three without a quantity input', () => {
  let ids: number[] = []
  for (const id of [101, 102, 103]) ids = selectCardSecret(ids, id)
  assert.deepEqual(ids, [101, 102, 103])
})
test('deselection reduces quantity and allows removing the final card', () => {
  assert.deepEqual(selectCardSecret([101, 102], 101), [102])
  assert.deepEqual(selectCardSecret([102], 102), [])
})
test('purchase limit blocks additions but permits deselection without mutation', () => {
  const ids = [101, 102]
  assert.deepEqual(selectCardSecret(ids, 103, 2), ids)
  assert.deepEqual(selectCardSecret(ids, 101, 2), [102])
  assert.deepEqual(selectCardSecret([], 101, 0), [])
  assert.deepEqual(ids, [101, 102])
})
