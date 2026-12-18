import assert from 'node:assert/strict'
import test from 'node:test'
import { createPinia, setActivePinia } from 'pinia'
import { useCartStore } from '../src/stores/cart.ts'

test('selected cards survive cart merge and reload, remain scoped to SKU and shrink with quantity', () => {
  const values = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  } })
  try {
    setActivePinia(createPinia())
    const cart = useCartStore()
    const item = { productId: 1, skuId: 11, slug: 'selected', title: {}, priceAmount: '9.90', cardSecretMode: 'selectable', cardSecretIds: [101] }
    cart.addItem(item, 1)
    cart.addItem({ ...item, cardSecretIds: [102] }, 1)
    cart.addItem({ ...item, skuId: 12, cardSecretIds: [201] }, 1)
    assert.deepEqual(cart.items[0]?.cardSecretIds, [101, 102])
    assert.deepEqual(cart.items[1]?.cardSecretIds, [201])
    cart.updateQuantity(1, 1, 11)
    assert.deepEqual(cart.items[0]?.cardSecretIds, [101])
    cart.patchItem(1, 11, { cardSecretIds: [103] })
    setActivePinia(createPinia())
    const restored = useCartStore()
    assert.deepEqual(restored.items[0]?.cardSecretIds, [103])
    assert.deepEqual(restored.items[1]?.cardSecretIds, [201])
  } finally {
    Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
