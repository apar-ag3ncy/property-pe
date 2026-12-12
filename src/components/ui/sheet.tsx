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
          <div className="sheet-handle" aria-hidden="true" />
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
