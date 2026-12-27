import type { PublishKnowledgeCheckDraftError } from '@inzpro/api-client/modules/knowledge-check-content'
import type { KnowledgeCheckDraftRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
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

import { usePublishKnowledgeCheckDraftMutation } from '../hooks/usePublishKnowledgeCheckDraftMutation'
import { oralQuestionRoute } from '../utils/routes'

type PublishKnowledgeCheckDialogProps = {
  checkId: OralKnowledgeCheckId
  draft: KnowledgeCheckDraftRevision
  offeredRevisionId: OralRevisionId
  disabled: boolean
}

export const PublishKnowledgeCheckDialog: React.FC<PublishKnowledgeCheckDialogProps> = ({
  checkId,
  draft,
  offeredRevisionId,
  disabled,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const [open, setOpen] = useState(false)
  const mutation = usePublishKnowledgeCheckDraftMutation(() => setOpen(false))

  const publish = () => {
    const request = {
      params: { questionId, checkId, revisionId: draft.revisionId },
      payload: { version: draft.version, oralRevisionId: offeredRevisionId },
    }

    void toast.promise(mutation.mutateAsync(request), {
      loading: { title: m['content.publishing']() },
      success: { title: m['knowledgeCheckContent.published']() },
      error: (error: PublishKnowledgeCheckDraftError) => ({
        title: Match.value(error).pipe(
          Match.tag('KnowledgeCheckDraftConflict', 'KnowledgeCheckNotFound', () =>
            m['content.conflict'](),
          ),
          Match.tag('KnowledgeCheckContentInvalid', () =>
            m['knowledgeCheckContent.invalidDraftContent'](),
          ),
          Match.tag('KnowledgeCheckBasisUnavailable', () =>
            m['knowledgeCheckContent.basisUnavailable'](),
          ),
          Match.tag('CompatibilityCheckRequired', () => m['contentProposals.required']()),
          Match.orElse(() => m['knowledgeCheckContent.publishFailed']()),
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
            variant="outline"
            disabled={disabled}
          />
        }
      >
        {m['content.publish']()}
      </DialogTrigger>
      <DialogContent closeLabel={m['common.close']()}>
        <DialogHeader>
          <DialogTitle>{m['knowledgeCheckContent.publishTitle']()}</DialogTitle>
          <DialogDescription>{m['knowledgeCheckContent.publishDescription']()}</DialogDescription>
        </DialogHeader>
        <p className="wrap-anywhere">{draft.prompt}</p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m['common.cancel']()}</DialogClose>
          <Button
            onClick={publish}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" />}
            {m['content.publish']()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
