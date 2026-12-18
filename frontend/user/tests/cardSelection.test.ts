import assert from 'node:assert/strict'
import test from 'node:test'
import { selectCardSecret } from '../src/utils/cardSelection.ts'

test('single-card purchases select and switch in one click', () => {
  assert.deepEqual(selectCardSecret([], 101, 1), [101])
  assert.deepEqual(selectCardSecret([101], 102, 1), [102])
  assert.deepEqual(selectCardSecret([102], 101, 1), [101])
})

test('clicking the selected single card keeps it selected', () => {
  assert.deepEqual(selectCardSecret([101], 101, 1), [101])
})

test('bulk purchases preserve quantity limits and allow deselection', () => {
  const selected = [101, 102]
  assert.deepEqual(selectCardSecret([101], 102, 2), [101, 102])
  assert.deepEqual(selectCardSecret(selected, 103, 2), [101, 102])
  assert.deepEqual(selectCardSecret(selected, 101, 2), [102])
  assert.deepEqual(selected, [101, 102])
})
