import type { OralKnowledgeCheckId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { LoaderCircle } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { useOpenKnowledgeCheckDraftMutation } from '../hooks/useOpenKnowledgeCheckDraftMutation'
import { oralQuestionRoute } from '../utils/routes'

type OpenKnowledgeCheckDraftButtonProps = { checkId: OralKnowledgeCheckId }

export const OpenKnowledgeCheckDraftButton: React.FC<OpenKnowledgeCheckDraftButtonProps> = ({
  checkId,
}) => {
  const { questionId } = oralQuestionRoute.useParams()
  const mutation = useOpenKnowledgeCheckDraftMutation()

  const openDraft = () =>
    void toast.promise(mutation.mutateAsync({ params: { questionId, checkId } }), {
      loading: { title: m['knowledgeCheckContent.opening']() },
      success: { title: m['knowledgeCheckContent.opened']() },
      error: { title: m['knowledgeCheckContent.openFailed']() },
    })

  return (
    <Button
      type="button"
      variant="outline"
      disabled={mutation.isPending}
      onClick={openDraft}
    >
      {mutation.isPending && <LoaderCircle className="animate-spin" />}
      {m['knowledgeCheckContent.edit']()}
    </Button>
  )
}
