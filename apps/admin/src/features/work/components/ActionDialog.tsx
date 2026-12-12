import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@inzpro/ui/components/dialog'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

type DialogProps = {
  title: string
  description: string
  children: (close: () => void) => React.ReactNode
}

export const ActionDialog = ({ title, description, children }: DialogProps) => {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
      >
        {title}
      </Button>
      <ActionModal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
      >
        {children}
      </ActionModal>
    </>
  )
}

type ActionModalProps = DialogProps & { open: boolean; onClose: VoidFunction }

export const ActionModal: React.FC<ActionModalProps> = ({
  open,
  onClose,
  title,
  description,
  children,
}) => {
  const changeOpen = (next: boolean) => {
    if (!next) {
      onClose()
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto"
        closeLabel={m['common.close']()}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {open && children(onClose)}
      </DialogContent>
    </Dialog>
  )
}
