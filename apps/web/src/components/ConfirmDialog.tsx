import { AlertDialog, Button } from '@heroui/react'
import { ErrorMessage } from './ui.tsx'

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  busy: boolean
  error: string | null
  onConfirm: () => void
  onCancel: () => void
}

// HeroUI keeps the focus inside, closes with Escape and gives the focus back.
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  busy,
  error,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <AlertDialog.Backdrop
      isOpen={open}
      isKeyboardDismissDisabled={busy}
      onOpenChange={(next) => {
        if (!next && !busy) onCancel()
      }}
    >
      <AlertDialog.Container size="sm">
        <AlertDialog.Dialog role="dialog">
          <AlertDialog.Header>
            <AlertDialog.Heading>{title}</AlertDialog.Heading>
          </AlertDialog.Header>
          <AlertDialog.Body className="space-y-4">
            <p>{message}</p>
            {error && <ErrorMessage>{error}</ErrorMessage>}
          </AlertDialog.Body>
          <AlertDialog.Footer>
            <Button
              variant="tertiary"
              onPress={onCancel}
              isDisabled={busy}
              autoFocus
            >
              {cancelLabel}
            </Button>
            <Button variant="danger" onPress={onConfirm} isDisabled={busy}>
              {busy ? 'Eliminando…' : confirmLabel}
            </Button>
          </AlertDialog.Footer>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  )
}
