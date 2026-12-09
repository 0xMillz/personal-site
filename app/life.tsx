'use client'

import { useEffect, useRef } from 'react'

const BACKGROUND = '#05060a'
const HUE_STEPS = 64
const SHADE_STEPS = 16
const STEP_MS = 70
const REDUCED_MOTION_STEP_MS = 450
const TRAIL_HALF_LIFE_MS = 320
const INJECT_EVERY = 90

function buildPalettes() {
  const alive: string[] = []
  const trail: string[] = []
  for (let h = 0; h < HUE_STEPS; h++) {
    const hue = (h / HUE_STEPS) * 360
    for (let s = 0; s < SHADE_STEPS; s++) {
      // Newborn cells flash near-white, then settle into the field colour.
      const flash = Math.exp(-s / 3)
      alive.push(`hsl(${hue} ${100 - 45 * flash}% ${58 + 34 * flash}%)`)
      const heat = s / (SHADE_STEPS - 1)
      trail.push(`hsl(${(hue + 40) % 360} 85% ${3 + 26 * heat ** 1.6}%)`)
    }
  }
  return { alive, trail }
}

export default function Life() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { alpha: false })
    if (!canvas || !ctx) return

    const { alive: alivePalette, trail: trailPalette } = buildPalettes()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    let cell = 8
    let cols = 0
    let rows = 0
    let cur = new Uint8Array(0)
    let next = new Uint8Array(0)
    let age = new Uint8Array(0)
    let heat = new Float32Array(0)
    let colHue = new Float32Array(0)
    let rowHue = new Float32Array(0)
    let generation = 0
    let population = 0

    const blob = (cx: number, cy: number, radius: number, density: number) => {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius || Math.random() > density) continue
          const x = (cx + dx + cols) % cols
          const y = (cy + dy + rows) % rows
          cur[y * cols + x] = 1
        }
      }
    }

    const randomBlob = () =>
      blob(
        Math.floor(Math.random() * cols),
        Math.floor(Math.random() * rows),
        4 + Math.floor(Math.random() * 5),
        0.45,
      )

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = window.innerWidth
      const height = window.innerHeight
      cell = width < 640 ? 6 : 8
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      cols = Math.ceil(width / cell)
      rows = Math.ceil(height / cell)
      const size = cols * rows
      cur = new Uint8Array(size)
      next = new Uint8Array(size)
      age = new Uint8Array(size)
      heat = new Float32Array(size)
      colHue = Float32Array.from({ length: cols }, (_, x) => (x / cols) * 0.35)
      rowHue = Float32Array.from({ length: rows }, (_, y) => (y / rows) * 0.25)
      for (let i = 0; i < size; i++) cur[i] = Math.random() < 0.2 ? 1 : 0
      generation = 0
    }

    const step = () => {
      population = 0
      for (let y = 0; y < rows; y++) {
        const up = ((y + rows - 1) % rows) * cols
        const mid = y * cols
        const down = ((y + 1) % rows) * cols
        for (let x = 0; x < cols; x++) {
          const l = (x + cols - 1) % cols
          const r = (x + 1) % cols
          const n =
            cur[up + l] + cur[up + x] + cur[up + r] +
            cur[mid + l] + cur[mid + r] +
            cur[down + l] + cur[down + x] + cur[down + r]
          const i = mid + x
          const lives = n === 3 || (n === 2 && cur[i] === 1)
          next[i] = lives ? 1 : 0
          if (lives) {
            population++
            age[i] = cur[i] ? Math.min(age[i] + 1, SHADE_STEPS - 1) : 0
          }
        }
      }
      ;[cur, next] = [next, cur]
      generation++

      // Left alone, a soup settles into still lifes and blinkers; fresh
      // chaos keeps the field moving indefinitely.
      if (population < cols * rows * 0.02) {
        for (let i = 0; i < 6; i++) randomBlob()
      } else if (generation % INJECT_EVERY === 0) {
        randomBlob()
      }
    }

    const draw = (now: number, dt: number) => {
      ctx.fillStyle = BACKGROUND
      ctx.fillRect(0, 0, cols * cell, rows * cell)

      const decay = Math.pow(0.5, dt / TRAIL_HALF_LIFE_MS)
      const shift = now * 0.00002
      const side = cell - 1
      for (let y = 0; y < rows; y++) {
        const base = rowHue[y] + shift
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const hueIndex = (((base + colHue[x]) % 1) * HUE_STEPS) | 0
          if (cur[i]) {
            heat[i] = 1
            ctx.fillStyle = alivePalette[hueIndex * SHADE_STEPS + age[i]]
          } else {
            const h = heat[i] * decay
            heat[i] = h
            if (h < 0.04) continue
            ctx.fillStyle =
              trailPalette[hueIndex * SHADE_STEPS + ((h * (SHADE_STEPS - 1)) | 0)]
          }
          ctx.fillRect(x * cell, y * cell, side, side)
        }
      }
    }

    let frame = 0
    let last = performance.now()
    let accumulator = 0
    const loop = (now: number) => {
      // Clamp so a backgrounded tab doesn't replay a burst of generations.
      const dt = Math.min(now - last, 100)
      last = now
      accumulator += dt
      const stepMs = reducedMotion.matches ? REDUCED_MOTION_STEP_MS : STEP_MS
      if (accumulator >= stepMs) {
        accumulator %= stepMs
        step()
      }
      draw(now, dt)
      frame = requestAnimationFrame(loop)
    }

    const paint = (event: PointerEvent) => {
      blob(Math.floor(event.clientX / cell), Math.floor(event.clientY / cell), 2, 0.6)
    }

    resize()
    frame = requestAnimationFrame(loop)
    window.addEventListener('resize', resize)
    canvas.addEventListener('pointermove', paint)
    canvas.addEventListener('pointerdown', paint)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      canvas.removeEventListener('pointermove', paint)
      canvas.removeEventListener('pointerdown', paint)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Conway's Game of Life"
      className="fixed inset-0 h-full w-full touch-none"
    />
  )
}
