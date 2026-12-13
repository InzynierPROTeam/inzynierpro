import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { WithdrawOralRevisionForm } from './WithdrawOralRevisionForm'

type WithdrawOralRevisionProps = { revisionId: OralRevisionId }

export const WithdrawOralRevision: React.FC<WithdrawOralRevisionProps> = ({ revisionId }) => {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="destructive"
          />
        }
      >
        {m['content.withdraw']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['content.withdrawTitle']()}</DialogTitle>
          <DialogDescription>{m['content.withdrawDescription']()}</DialogDescription>
        </DialogHeader>
        <WithdrawOralRevisionForm
          revisionId={revisionId}
          onWithdrawn={close}
        />
      </DialogContent>
    </Dialog>
  )
}
