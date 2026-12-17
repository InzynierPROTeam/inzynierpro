import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@inzpro/ui/components/dialog'
import { m } from '~admin/paraglide/messages.js'

export type ActionDialogContentProps = {
  title: string
  description: string
  children: (close: () => void) => React.ReactNode
}

type ActionModalProps = ActionDialogContentProps & { open: boolean; onClose: VoidFunction }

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
