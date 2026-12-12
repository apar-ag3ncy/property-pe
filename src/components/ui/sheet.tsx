'use client'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  title: string
  description?: string
  children: ReactNode
}) {
  const opener = useRef<HTMLElement | null>(null),
    descriptionId = useId()
  const drag = useRef<{ y: number; sheet: HTMLElement } | null>(null)
  function release() {
    if (!drag.current) return
    const { sheet } = drag.current
    delete sheet.dataset.dragging
    sheet.style.removeProperty('translate')
    drag.current = null
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-shade" />
        <Dialog.Content
          className="pp-sheet"
          data-lenis-prevent=""
          aria-describedby={description ? descriptionId : undefined}
          onOpenAutoFocus={() => {
            opener.current = document.activeElement as HTMLElement
          }}
          onCloseAutoFocus={(e) => {
            if (opener.current?.isConnected) {
              e.preventDefault()
              opener.current.focus({ preventScroll: true })
            }
          }}
        >
          <div
            className="sheet-handle"
            aria-hidden="true"
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0) return
              const sheet = event.currentTarget.parentElement
              if (!sheet) return
              event.currentTarget.setPointerCapture(event.pointerId)
              sheet.dataset.dragging = ''
              drag.current = { y: event.clientY, sheet }
            }}
            onPointerMove={(event) => {
              if (!event.isPrimary || !drag.current) return
              const { sheet, y } = drag.current
              if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                sheet.style.translate =
                  '0 ' + Math.max(0, event.clientY - y) + 'px'
            }}
            onPointerUp={(event) => {
              if (!event.isPrimary || !drag.current) return
              if (event.clientY - drag.current.y > 68) onOpenChange(false)
              release()
            }}
            onLostPointerCapture={release}
          />
          <div className="sheet-head">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Close sheet">
              <X size={20} />
            </Dialog.Close>
          </div>
          {description && (
            <Dialog.Description
              id={descriptionId}
              className="sheet-description"
            >
              {description}
            </Dialog.Description>
          )}
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
