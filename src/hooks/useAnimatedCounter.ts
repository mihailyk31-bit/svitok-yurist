import { useState, useEffect, useRef } from 'react'

function easeOut(t: number): number {
  return 1 - (1 - t) ** 3
}

interface CounterResult {
  ref: React.RefObject<HTMLDivElement | null>
  value: number
}

export function useAnimatedCounter(target: number, duration = 600): CounterResult {
  const [value, setValue] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setValue(0)

    if (target === 0) return

    const el = containerRef.current
    if (!el) return

    let rafId: number
    let startTime: number | null = null
    let started = false

    function tick(ts: number) {
      if (!startTime) startTime = ts
      const progress = Math.min((ts - startTime) / duration, 1)
      setValue(Math.round(easeOut(progress) * target))
      if (progress < 1) rafId = requestAnimationFrame(tick)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started) {
          started = true
          rafId = requestAnimationFrame(tick)
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )

    observer.observe(el)

    return () => {
      observer.disconnect()
      cancelAnimationFrame(rafId)
    }
  }, [target, duration])

  return { ref: containerRef, value }
}
