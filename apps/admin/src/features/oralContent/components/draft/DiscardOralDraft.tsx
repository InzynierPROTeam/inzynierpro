import type { DiscardOralDraftError } from '@inzpro/api-client/modules/oral-content'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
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

import { useDiscardOralDraftMutation } from '../../hooks/useDiscardOralDraftMutation'
import { oralQuestionRoute } from '../../utils/routes'

type DiscardOralDraftProps = {
  revisionId: OralRevisionId
  version: QuestionDraftVersion
  publishedRevisionId: OralRevisionId | null
  disabled: boolean
}

export const DiscardOralDraft: React.FC<DiscardOralDraftProps> = ({
  revisionId,
  version,
  publishedRevisionId,
  disabled,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const [open, setOpen] = useState(false)
  const mutation = useDiscardOralDraftMutation(() => setOpen(false))

  const discard = () => {
    const request = { params: { questionId, revisionId }, query: { version } }

    void toast.promise(mutation.mutateAsync(request), {
      loading: { title: m['content.discarding']() },
      success: { title: m['content.discarded']() },
      error: (error: DiscardOralDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('OralDraftConflict', 'OralQuestionNotFound', () => m['content.conflict']()),
          Match.orElse(() => m['content.discardFailed']()),
        ),
      }),
    })
  }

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
          <DialogDescription>
            {publishedRevisionId
              ? m['content.discardDescription']()
              : m['content.discardNewDescription']()}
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
            {m['content.discard']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
