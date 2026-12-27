import type { DiscardKnowledgeCheckDraftError } from '@inzpro/api-client/modules/knowledge-check-content'
import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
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

import { useDiscardKnowledgeCheckDraftMutation } from '../hooks/useDiscardKnowledgeCheckDraftMutation'
import { oralQuestionRoute } from '../utils/routes'

type DiscardKnowledgeCheckDraftProps = {
  checkId: OralKnowledgeCheckId
  revisionId: OralKnowledgeCheckRevisionId
  version: QuestionDraftVersion
  published: boolean
  disabled: boolean
}

export const DiscardKnowledgeCheckDraft: React.FC<DiscardKnowledgeCheckDraftProps> = ({
  checkId,
  revisionId,
  version,
  published,
  disabled,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const [open, setOpen] = useState(false)
  const mutation = useDiscardKnowledgeCheckDraftMutation(() => setOpen(false))

  const discard = () => {
    const request = { params: { questionId, checkId, revisionId }, query: { version } }

    void toast.promise(mutation.mutateAsync(request), {
      loading: { title: m['content.discarding']() },
      success: { title: m['content.discarded']() },
      error: (error: DiscardKnowledgeCheckDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('KnowledgeCheckDraftConflict', 'KnowledgeCheckNotFound', () =>
            m['content.conflict'](),
          ),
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
            {published
              ? m['knowledgeCheckContent.discardDescription']()
              : m['knowledgeCheckContent.discardNewDescription']()}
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
