import type { SourceEdition } from '@inzpro/api-contracts/modules/learning-content/responses'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { toast } from '@inzpro/ui/components/toast'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useDiscardEditionMutation } from '../hooks/useDiscardEditionMutation'
import { discardToast } from '../utils'

type DiscardEditionProps = { edition: typeof SourceEdition.Type; disabled: boolean }

export const DiscardEdition = ({ edition, disabled }: DiscardEditionProps) => {
  const [open, setOpen] = useState(false)
  const mutation = useDiscardEditionMutation(edition.documentId, () => setOpen(false))

  const discard = () =>
    void toast.promise(mutation.mutateAsync({ params: { editionId: edition.id } }), discardToast())

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            disabled={disabled || mutation.isPending}
          />
        }
      >
        {m['sources.discardEdition']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['sources.discardEditionTitle']()}</DialogTitle>
          <DialogDescription>
            {edition.reviewBuildId === null
              ? m['sources.discardEditionDescription']()
              : m['sources.discardBuiltEditionDescription']()}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m['common.cancel']()}</DialogClose>
          <Button
            variant="destructive"
            onClick={discard}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" />}
            {m['sources.discardEdition']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
