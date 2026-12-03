// The one moment of motion: the yearly total rolls into place like a meter wheel after the second reading.
// It waits until typing has paused, so the figure does not spin on every keystroke. The vendored CountUp
// skips the animation when the person has asked for reduced motion.

import { useEffect, useState } from 'react'
import CountUp from '../vendor/react-bits/CountUp.tsx'

export function useSettled<T>(value: T, ms = 450): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return settled
}

export function YearlyFigure({ value }: { value: number }) {
  const settled = useSettled(value)
  return (
    <span className="yearly-figure">
      <CountUp to={settled} mode="roll" trigger="load" separator="," duration={1.1} easing="easeOut" />
    </span>
  )
}
