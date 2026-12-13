import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { AddRegionalLinkForm } from './AddRegionalLinkForm'

export const AddRegionalLinkDialog = () => {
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
            variant="outline"
          />
        }
      >
        <Plus />
        {m['oralContent.addLink']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['oralContent.addLink']()}</DialogTitle>
          <DialogDescription>{m['oralContent.addLinkDescription']()}</DialogDescription>
        </DialogHeader>
        <AddRegionalLinkForm onAdded={close} />
      </DialogContent>
    </Dialog>
  )
}
