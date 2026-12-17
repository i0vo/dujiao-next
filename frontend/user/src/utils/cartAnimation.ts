// custom: 按钮收拢后飞入购物车；保留原位，落入两秒后恢复，限制活跃节点数量。
const flights = new Set<Animation>()
const pulses = new WeakMap<Element, Animation>()
const departures = new WeakMap<Element, Animation>()
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function pulseCartIcon(event?: MouseEvent) {
  if (reducedMotion()) return
  const source = event?.currentTarget
  if (!(source instanceof Element)) return
  const icon = source.querySelector('svg')
  if (!icon) return
  pulses.get(icon)?.cancel()
  const animation = icon.animate([
    { transform: 'translateY(0) scale(1)' },
    { transform: 'translateY(-3px) scale(1.16)', offset: .4 },
    { transform: 'translateY(0) scale(1)' },
  ], { duration: 280, easing: 'cubic-bezier(.2,.7,.3,1)' })
  pulses.set(icon, animation)
}

export function animateCartAdd(event?: MouseEvent) {
  if (!event || reducedMotion()) return
  const target = [...document.querySelectorAll('[data-cart-target], .app-tabbar a[href="/cart"]')]
    .find(el => {
      const rect = el.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden'
        && rect.bottom > 0 && rect.top < window.innerHeight
    })
  if (!target) { pulseCartIcon(event); return }
  const source = event.currentTarget
  if (!(source instanceof Element)) return
  const start = source.getBoundingClientRect()
  const end = (target.querySelector('svg') || target).getBoundingClientRect()
  const x = start.left + start.width / 2
  const y = start.top + start.height / 2
  const dx = end.left + end.width / 2 - x
  const dy = end.top + end.height / 2 - y
  const lift = Math.min(140, Math.max(48, Math.abs(dx) * .18))
  const style = getComputedStyle(source)
  const color = style.color
  const background = style.backgroundColor
  const rounded = `inset(${Math.max(0, (start.height - 28) / 2)}px ${Math.max(0, (start.width - 28) / 2)}px round 14px)`
  // 读完布局再写入；飞行期间不测量布局，原按钮保留占位及焦点。
  if (flights.size >= 16) flights.values().next().value?.cancel()
  departures.get(source)?.cancel()
  const departure = source.animate([
    { opacity: 0, offset: 0 },
    { opacity: 0, offset: 2800 / 3040 },
    { opacity: 1, offset: 1 },
  ], { duration: 3040, easing: 'ease-out' })
  departures.set(source, departure)
  const dot = document.createElement('span')
  dot.setAttribute('aria-hidden', 'true')
  Object.assign(dot.style, {
    position: 'fixed', left: `${start.left}px`, top: `${start.top}px`,
    width: `${start.width}px`, height: `${start.height}px`,
    background, color, pointerEvents: 'none', zIndex: '10000',
    display: 'grid', placeItems: 'center', font: style.font,
    borderRadius: style.borderRadius, contain: 'layout style paint',
    willChange: 'transform, opacity',
  })
  const label = document.createElement('span')
  label.textContent = source.textContent
  dot.append(label)
  document.body.append(dot)
  label.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' })
  const frames: Keyframe[] = [
    { transform: 'translate3d(0,0,0) scale(1)', clipPath: 'inset(0 round 8px)', background, opacity: 1, offset: 0 },
    { transform: 'translate3d(0,-6px,0) scale(1)', clipPath: rounded, background: color, opacity: 1, offset: .25 },
    ...Array.from({ length: 25 }, (_, i) => {
      const t = i / 24
      return {
        transform: `translate3d(${dx * t}px, ${dy * t - 4 * lift * t * (1 - t) - 6 * (1 - t)}px, 0) scale(${1 - .45 * t})`,
        clipPath: rounded, background: color,
        opacity: t > .88 ? (1 - t) / .12 : 1,
        offset: .25 + .75 * t,
      }
    }),
  ]
  const animation = dot.animate(frames, { duration: 800, easing: 'cubic-bezier(.3,0,.3,1)' })
  flights.add(animation)
  const cleanup = () => { flights.delete(animation); dot.remove() }
  animation.oncancel = cleanup
  animation.onfinish = () => {
    cleanup()
    if (!target.isConnected) return
    const icon = target.querySelector('svg')
    if (!icon) return
    pulses.get(icon)?.cancel()
    const pulse = icon.animate([
      { transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .4 }, { transform: 'scale(1)' },
    ], { duration: 240, easing: 'ease-out' })
    pulses.set(icon, pulse)
  }
  return true
}
