import type { OralRegionalLink } from '@inzpro/api-contracts/modules/oral-content/responses'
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
import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useRemoveRegionalLinkMutation } from '../../hooks/useRemoveRegionalLinkMutation'
import { oralQuestionRoute } from '../../utils/routes'

type RemoveRegionalLinkProps = { link: OralRegionalLink }

export const RemoveRegionalLink: React.FC<RemoveRegionalLinkProps> = ({ link }) => {
  const { questionId } = oralQuestionRoute.useParams()
  const [open, setOpen] = useState(false)
  const mutation = useRemoveRegionalLinkMutation(() => setOpen(false))

  const remove = () =>
    void toast.promise(mutation.mutateAsync({ params: { questionId, linkId: link.id } }), {
      loading: { title: m['content.saving']() },
      success: { title: m['oralContent.linkRemoved']() },
      error: { title: m['oralContent.linkFailed']() },
    })

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
    >
      <DialogTrigger
        render={
          <Button
            type="button"
            size="icon-md"
            variant="ghost"
            aria-label={m['oralContent.removeLink']()}
          />
        }
      >
        <Trash2 />
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['oralContent.removeLink']()}</DialogTitle>
          <DialogDescription>{link.chamberName}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
              />
            }
          >
            {m['common.cancel']()}
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={mutation.isPending}
            onClick={remove}
          >
            {m['oralContent.removeLink']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
