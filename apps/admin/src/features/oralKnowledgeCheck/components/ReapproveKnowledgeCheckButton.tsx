import type { ReapproveKnowledgeCheckError } from '@inzpro/api-client/modules/knowledge-check-content'
import type {
  OralKnowledgeCheckId,
  OralKnowledgeCheckRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { Match } from 'effect'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useReapproveKnowledgeCheckMutation } from '../hooks/useReapproveKnowledgeCheckMutation'
import { oralQuestionRoute } from '../utils/routes'

type ReapproveKnowledgeCheckButtonProps = {
  checkId: OralKnowledgeCheckId
  revisionId: OralKnowledgeCheckRevisionId
  oralRevisionId: OralRevisionId
}

export const ReapproveKnowledgeCheckButton: React.FC<ReapproveKnowledgeCheckButtonProps> = ({
  checkId,
  revisionId,
  oralRevisionId,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = useReapproveKnowledgeCheckMutation()

  const reapprove = () => {
    const request = {
      params: { questionId, checkId, revisionId },
      payload: { oralRevisionId },
    }

    void toast.promise(mutation.mutateAsync(request), {
      loading: { title: m['knowledgeCheckContent.reapproving']() },
      success: { title: m['knowledgeCheckContent.reapproved']() },
      error: (error: ReapproveKnowledgeCheckError) => ({
        title: Match.value(error).pipe(
          Match.tag('KnowledgeCheckNotReapprovable', 'KnowledgeCheckNotFound', () =>
            m['content.conflict'](),
          ),
          Match.tag('KnowledgeCheckBasisUnavailable', () =>
            m['knowledgeCheckContent.basisUnavailable'](),
          ),
          Match.orElse(() => m['knowledgeCheckContent.reapproveFailed']()),
        ),
      }),
    })
  }

  return (
    <Button
      type="button"
      variant="outline"
      disabled={mutation.isPending}
      onClick={reapprove}
    >
      {mutation.isPending && <LoaderCircle className="animate-spin" />}
      {m['knowledgeCheckContent.reapprove']()}
    </Button>
  )
}
