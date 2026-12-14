'use client'

import { Check } from 'lucide-react'
import type { Theme } from '@/lib/server/types'
import './card-style-picker.css'

export const themes = [
  { value: 'signature', name: 'Signature black', label: 'Signature' },
  { value: 'editorial', name: 'Editorial grey', label: 'Editorial' },
  { value: 'classic', name: 'Classic white', label: 'Classic' },
] as const

export type StyleControl = {
  onChange: (value: Theme) => void
  saving?: boolean
  error?: string
}

export function CardStylePicker({
  value,
  onChange,
  saving = false,
  error,
}: StyleControl & { value: Theme }) {
  return (
    <div className="card-style-picker" role="group" aria-label="Card style">
      <div className="card-style-heading">
        <span>Card style</span>
        <span role="status">
          {saving
            ? 'Saving…'
            : themes.find((theme) => theme.value === value)?.name}
        </span>
      </div>
      <div className="card-style-options">
        {themes.map((theme, index) => (
          <button
            type="button"
            key={theme.value}
            aria-label={theme.name}
            title={theme.name}
            onKeyDown={(event) => {
              const delta =
                event.key === 'ArrowLeft'
                  ? -1
                  : event.key === 'ArrowRight'
                    ? 1
                    : 0
              if (!delta) return
              event.preventDefault()
              const next = (index + delta + themes.length) % themes.length
              event.currentTarget.parentElement
                ?.querySelectorAll('button')
                [next]?.focus()
              onChange(themes[next].value)
            }}
            aria-pressed={theme.value === value}
            onClick={() => onChange(theme.value)}
          >
            <span className="style-swatch" data-theme={theme.value} aria-hidden>
              {theme.value === value && <Check size={12} strokeWidth={3} />}
            </span>
            {theme.label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="bk-error">
          {error}
        </p>
      )}
    </div>
  )
}
