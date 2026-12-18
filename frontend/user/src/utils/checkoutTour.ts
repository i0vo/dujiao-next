// custom: Share a four-hour automatic tour cooldown across tabs and sessions.
export const CHECKOUT_TOUR_INTERVAL = 4 * 60 * 60 * 1000
export function canAutoStartCheckoutTour(lastStarted: number, now = Date.now()) {
  return !Number.isFinite(lastStarted) || lastStarted <= 0 || now < lastStarted || now - lastStarted >= CHECKOUT_TOUR_INTERVAL
}

export interface TourRect {
  top: number
  bottom: number
  left: number
  right: number
}

export type TourSide = 'top' | 'right' | 'bottom' | 'left' | 'center'

// custom: Prefer the step's requested side and fall back within the viewport on phones.
export function placeCheckoutTour(
  target: TourRect | null,
  viewport: { width: number; height: number },
  contentHeight: number,
  preferred: Exclude<TourSide, 'center'> = 'bottom',
) {
  const margin = 16
  const gap = 12
  const width = Math.min(336, Math.max(0, viewport.width - margin * 2))
  const height = Math.min(contentHeight, Math.max(0, viewport.height - margin * 2))
  const maxTop = Math.max(margin, viewport.height - height - margin)
  const maxLeft = Math.max(margin, viewport.width - width - margin)
  const clampTop = (value: number) => Math.min(Math.max(margin, value), maxTop)
  const clampLeft = (value: number) => Math.min(Math.max(margin, value), maxLeft)

  if (!target) {
    return { top: clampTop((viewport.height - height) / 2), left: clampLeft((viewport.width - width) / 2), width, side: 'center' as TourSide }
  }
  const centerTop = clampTop((target.top + target.bottom - height) / 2)
  const positions = {
    bottom: { top: target.bottom + gap, left: clampLeft(target.left) },
    top: { top: target.top - height - gap, left: clampLeft(target.left) },
    right: { top: centerTop, left: target.right + gap },
    left: { top: centerTop, left: target.left - width - gap },
  }
  const order: Array<Exclude<TourSide, 'center'>> = [preferred, 'bottom', 'top', 'right', 'left']
  for (const side of order) {
    const position = positions[side]
    if (position.top >= margin && position.top <= maxTop && position.left >= margin && position.left <= maxLeft) {
      return { ...position, width, side: side as TourSide }
    }
  }
  return { top: maxTop, left: clampLeft(target.left), width, side: 'center' as TourSide }
}
