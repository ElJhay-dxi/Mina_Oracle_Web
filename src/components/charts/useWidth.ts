import { useEffect, useRef, useState } from 'react'

// Measures an element's width so charts can draw crisp at any size
export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    if (!ref.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return { ref, width }
}

// Rounds the top of an axis up to a tidy number (1, 2, 2.5, 5 x 10^n)
export function niceMax(value: number): number {
  if (value <= 0) return 1
  const power = 10 ** Math.floor(Math.log10(value))
  const steps = [1, 2, 2.5, 5, 10]
  const step = steps.find((s) => s * power >= value) ?? 10
  return step * power
}
