
// custom: PixelSnow sprites and layered motion adapted from the supplied React Bits reference.
const SPRITES: string[][] = [
    ['@'],
    ['.x.', 'x@x', '.x.'],
    ['..x..', 'x.o.x', '.o@o.', 'x.o.x', '..x..'],
    ['...x...', '.x.o.x.', '..ooo..', 'xoo@oox', '..ooo..', '.x.o.x.', '...x...'],
    [
      '....x....',
      '.x..o..x.',
      '..o.o.o..',
      '...ooo...',
      'xooo@ooox',
      '...ooo...',
      '..o.o.o..',
      '.x..o..x.',
      '....x....'
    ],
    ['x...x', '.o.o.', '..@..', '.o.o.', 'x...x'],
    ['x..x..x', '.o.o.o.', '..ooo..', 'xoo@oox', '..ooo..', '.o.o.o.', 'x..x..x'],
    [
      'x...x...x',
      '.o..o..o.',
      '..o.o.o..',
      '...ooo...',
      'xooo@ooox',
      '...ooo...',
      '..o.o.o..',
      '.o..o..o.',
      'x...x...x'
    ]
  ]

const WEIGHTS = [0.46, 0.27, 0.15, 0.08, 0.04]
const FALL = [16, 24, 34, 48, 66]
const LIGHT = [0.42, 0.58, 0.76, 0.92, 1]
type Flake = { x: number; y: number; vx: number; vy: number; level: number; slot: number; phase: number; rate: number; drift: number; sparkle: number }

export function createPixelSnow(container: HTMLElement, canvas: HTMLCanvasElement, isLight: () => boolean) {
  const context = canvas.getContext('2d', { alpha: true })
  if (!context) {
    console.warn('[PixelSnow] Canvas is unavailable; keeping the page background.')
    return
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const hover = matchMedia('(hover: hover) and (pointer: fine)')
  const flakes: Flake[] = []
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, at: 0, inside: false }
  let sprites: HTMLCanvasElement[] = []
  let width = 1
  let height = 1
  let ratio = 1
  let pixel = 3
  let clock = 0
  let intro = motion.matches ? 1 : 0
  let push = 0
  let last = 0
  let raf = 0
  let visible = true
  let enabled = true
  let disposed = false
  let resizePending = true

  // Cache the pixel crystals and their soft halos; no per-flake blur or pixel construction in frames.
  const buildSprites = () => {
    const style = getComputedStyle(container)
    const token = style.getPropertyValue('--ui-info').trim()
    const probe = document.createElement('canvas').getContext('2d')!
    probe.canvas.width = probe.canvas.height = 1
    probe.fillStyle = token
    probe.fillRect(0, 0, 1, 1)
    const color = probe.getImageData(0, 0, 1, 1).data
    const tint = [0, 1, 2].map(i => Math.round(color[i]! * (isLight() ? 0.35 : 0.38) + (isLight() ? 127 : 220) * (isLight() ? 0.65 : 0.62)))
    const rgb = tint.join(',')
    sprites = SPRITES.map(rows => {
      const image = document.createElement('canvas')
      const side = rows.length * pixel
      const padding = pixel * 3
      image.width = image.height = Math.ceil((side + padding * 2) * ratio)
      const paint = image.getContext('2d')!
      paint.scale(ratio, ratio)
      if (!isLight()) {
        const center = padding + side / 2
        const halo = paint.createRadialGradient(center, center, 0, center, center, center)
        halo.addColorStop(0, `rgba(${rgb},0.16)`)
        halo.addColorStop(1, `rgba(${rgb},0)`)
        paint.fillStyle = halo
        paint.fillRect(0, 0, side + padding * 2, side + padding * 2)
      }
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const mark = row[x]
          if (mark === '.') continue
          const white = mark === '@' ? 0.45 : mark === 'o' ? 0.22 : 0
          const fill = tint.map(value => Math.round(value + (255 - value) * white))
          paint.fillStyle = `rgb(${fill.join(',')})`
          paint.fillRect(padding + x * pixel, padding + y * pixel, pixel, pixel)
        }
      })
      return image
    })
  }
  const spawn = (top: boolean): Flake => {
    let level = 0
    let weight = Math.random()
    while (level < WEIGHTS.length - 1 && weight > WEIGHTS[level]!) {
      weight -= WEIGHTS[level]!
      level++
    }
    const slot = level >= 2 && Math.random() > 0.5 ? level + 3 : level
    return { x: Math.random() * width, y: top ? -30 - Math.random() * 30 : Math.random() * height,
      vx: 0, vy: FALL[level]!, level, slot, phase: Math.random() * Math.PI * 2,
      rate: 0.3 + Math.random() * 0.7, drift: 0.7 + Math.random() * 0.6, sparkle: Math.random() * Math.PI * 2 }
  }
  const resize = () => {
    const oldWidth = width
    const oldHeight = height
    width = Math.max(1, container.clientWidth)
    height = Math.max(1, container.clientHeight)
    ratio = Math.min(devicePixelRatio || 1, 2)
    pixel = Math.round(3 * ratio) / ratio
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    for (const flake of flakes) {
      flake.x *= width / oldWidth
      flake.y *= height / oldHeight
    }
    // Density follows viewport area, so phones keep the reference spacing without desktop particle counts.
    const count = Math.min(4000, Math.round(width * height / 3200 * 0.5))
    flakes.length = Math.min(flakes.length, count)
    while (flakes.length < count) flakes.push(spawn(false))
    buildSprites()
    resizePending = false
  }
  const frame = (now: number) => {
    raf = 0
    if (!enabled || disposed || !visible || document.hidden) return
    if (resizePending) resize()
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    last = now
    if (!motion.matches) {
      clock += dt
      intro = Math.min(1, intro + dt / 1.4)
    } else intro = 1
    const goal = pointer.inside && hover.matches && !motion.matches ? 1 : 0
    push += (goal - push) * (1 - Math.exp(-dt * (goal ? 6 : 3)))
    pointer.vx *= Math.exp(-dt * 6)
    pointer.vy *= Math.exp(-dt * 6)
    context.clearRect(0, 0, width, height)
    for (const flake of flakes) {
      const level = flake.level
      if (!motion.matches) {
        const parallax = 1 - 0.6 * (1 - (level + 1) / 5) * 0.75
        const swing = Math.sin(clock * flake.rate + flake.phase) * 0.5 * (6 + level * 7)
        const ease = 1 - Math.exp(-dt * 2.2)
        flake.vx += ((0.25 * 60 * parallax + swing) * flake.drift - flake.vx) * ease
        flake.vy += (FALL[level]! * parallax * flake.drift - flake.vy) * ease
        if (push > 0.001 && pointer.inside) {
          const dx = flake.x - pointer.x
          const dy = flake.y - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance < 140 && distance > 0.001) {
            const near = 1 - distance / 140
            const repel = near ** 3 * push * 1500 * dt
            const carry = near ** 2 * push * dt * 5
            flake.vx += dx / distance * repel + pointer.vx * carry
            flake.vy += dy / distance * repel + pointer.vy * carry
          }
        }
        flake.x += flake.vx * dt
        flake.y += flake.vy * dt
        if (flake.y > height + 30) { flake.x = Math.random() * width; flake.y = -30 }
        if (flake.x > width + 30) flake.x = -30
        else if (flake.x < -30) flake.x = width + 30
      }
      const reveal = Math.min(1, Math.max(0, (intro * 1.75 - flake.y / height) / 0.35))
      const spark = Math.max(0, Math.sin(clock * 0.9 + flake.sparkle)) ** 60 * 0.35
      context.globalAlpha = Math.min(1, (1 - 0.6 * (1 - LIGHT[level]!)) * (0.85 + spark * 0.6)) * reveal * reveal
      const sprite = sprites[flake.slot]!
      // Preserve crystal pixels while translating continuously instead of jumping by a 3px grid.
      context.drawImage(sprite, flake.x - sprite.width / ratio / 2,
        flake.y - sprite.height / ratio / 2, sprite.width / ratio, sprite.height / ratio)
    }
    context.globalAlpha = 1
    if (!motion.matches) raf = requestAnimationFrame(frame)
    else last = 0
  }
  const wake = () => {
    if (!raf && enabled && !disposed && visible && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const onResize = () => { resizePending = true; wake() }
  const onMove = (event: PointerEvent) => {
    if (!enabled || event.pointerType !== 'mouse' || !hover.matches || motion.matches) return
    const now = performance.now()
    const elapsed = Math.max(1, now - pointer.at) / 1000
    const clamp = (value: number) => Math.max(-3000, Math.min(3000, value))
    pointer.vx = pointer.inside ? clamp((event.clientX - pointer.x) / elapsed) : 0
    pointer.vy = pointer.inside ? clamp((event.clientY - pointer.y) / elapsed) : 0
    pointer.x = event.clientX
    pointer.y = event.clientY
    pointer.at = now
    pointer.inside = true
  }
  const onLeave = () => { pointer.inside = false }
  const onVisibility = () => {
    cancelAnimationFrame(raf)
    raf = 0
    last = 0
    pointer.inside = false
    wake()
  }
  const onMotion = () => { pointer.inside = false; last = 0; wake() }
  const sizes = new ResizeObserver(onResize)
  sizes.observe(container)
  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting)
    cancelAnimationFrame(raf)
    raf = 0
    last = 0
    wake()
  })
  intersection.observe(container)
  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
  motion.addEventListener('change', onMotion)
  hover.addEventListener('change', onLeave)
  wake()
  return {
    refresh() { buildSprites(); wake() },
    setActive(value: boolean) {
      enabled = value
      if (!enabled) { cancelAnimationFrame(raf); raf = 0; pointer.inside = false }
      last = 0
      wake()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(raf)
      sizes.disconnect()
      intersection.disconnect()
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      motion.removeEventListener('change', onMotion)
      hover.removeEventListener('change', onLeave)
      sprites.length = 0
      flakes.length = 0
    }
  }
}
