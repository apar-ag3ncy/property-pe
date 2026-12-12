'use client'

import { Check } from 'lucide-react'
import type { Theme } from '@/lib/server/types'
import { themes } from './client'

export function CardStylePicker({
  value,
  onChange,
  saving = false,
  error,
}: {
  value: Theme
  onChange: (value: Theme) => void
  saving?: boolean
  error?: string
}) {
  return (
    <div className="card-style-picker" role="group" aria-label="Card style">
      <div className="card-style-heading">
        <span>Card style</span>
        <span role="status">{saving ? 'Saving…' : null}</span>
      </div>
      <div className="card-style-options">
        {themes.map((theme) => (
          <button
            type="button"
            key={theme.value}
            aria-label={theme.name}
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
