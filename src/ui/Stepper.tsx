// A large number field with minus and plus buttons, for use with one thumb at the meter.

import { useId } from 'react'

interface Props {
  label: string
  value: number
  onChange: (n: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
  id?: string
}

export function Stepper({ label, value, onChange, step = 1, min = 0, max = 9999, suffix, id }: Props) {
  const auto = useId()
  const inputId = id ?? auto
  return (
    <div className="stepper">
      <label htmlFor={inputId}>{label}</label>
      <div className="stepper-row">
        <button type="button" className="step-btn" aria-label={`${label}: ${step} less`} onClick={() => onChange(Math.max(min, value - step))}>
          −
        </button>
        <input
          id={inputId}
          className="num"
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const n = e.currentTarget.valueAsNumber
            onChange(Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : min)
          }}
        />
        <button type="button" className="step-btn" aria-label={`${label}: ${step} more`} onClick={() => onChange(Math.min(max, value + step))}>
          +
        </button>
        {suffix ? <span className="stepper-suffix">{suffix}</span> : null}
      </div>
    </div>
  )
}
