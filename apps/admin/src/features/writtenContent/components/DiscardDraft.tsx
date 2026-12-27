import type { DiscardWrittenDraftError } from '@inzpro/api-client/modules/written-content'
import type { WrittenDraftRef } from '@inzpro/api-contracts/modules/written-content/responses'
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
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useDiscardDraftMutation } from '../hooks/useDiscardDraftMutation'

type DiscardDraftProps = {
  draft: WrittenDraftRef
  warning: string
  disabled: boolean
}

export const DiscardDraft: React.FC<DiscardDraftProps> = ({
  draft: { questionId, revisionId, version },
  warning,
  disabled,
}) => {
  const [open, setOpen] = useState(false)
  const mutation = useDiscardDraftMutation(() => setOpen(false))

  const discard = () =>
    void toast.promise(
      mutation.mutateAsync({ params: { questionId, revisionId }, query: { version } }),
      {
        loading: { title: m['content.discarding']() },
        success: { title: m['content.discarded']() },
        error: (error: DiscardWrittenDraftError) => ({
          title: Match.value(error).pipe(
            Match.tag('WrittenDraftConflict', 'WrittenQuestionNotFound', () =>
              m['content.conflict'](),
            ),
            Match.orElse(() => m['content.discardFailed']()),
          ),
        }),
      },
    )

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
            disabled={disabled}
          />
        }
      >
        {m['content.discard']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['content.discardTitle']()}</DialogTitle>
          <DialogDescription>{warning}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m['common.cancel']()}</DialogClose>
          <Button
            variant="destructive"
            onClick={discard}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" />}
            {m['content.discard']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
