import { ref } from 'vue'

const STORAGE_KEY = 'dujiao_background'
type Background = 'none' | 'snow' | 'galaxy'
const readBackground = (): Background => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'snow' || saved === 'galaxy' ? saved : 'none'
  } catch { return 'none' }
}
const background = ref<Background>(readBackground())

// custom: Share the background preference between storefront and reseller controls.
export function useBackground() {
  const toggleBackground = () => {
    background.value = background.value === 'none' ? 'snow' : background.value === 'snow' ? 'galaxy' : 'none'
    try { localStorage.setItem(STORAGE_KEY, background.value) }
    catch { /* Keep the in-memory preference when browser storage is unavailable. */ }
  }
  return { background, toggleBackground }
}
