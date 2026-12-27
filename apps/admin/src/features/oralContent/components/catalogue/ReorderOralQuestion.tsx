import type { OralQuestionSummary } from '@inzpro/api-contracts/modules/oral-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { useReorderOralQuestionMutation } from '../../hooks/useReorderOralQuestionMutation'
import { oralQuestionsRoute } from '../../utils/routes'

type ReorderOralQuestionProps = { question: OralQuestionSummary }

export const ReorderOralQuestion: React.FC<ReorderOralQuestionProps> = ({ question }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { categoryId } = oralQuestionsRoute.useSearch()
  const mutation = useReorderOralQuestionMutation()
  const { questionId, previousQuestionId, nextQuestionId } = question

  if (!categoryId || !hasPermission(session, contentEditPermission)) {
    return null
  }

  const move = (direction: 'before' | 'after', neighborId: OralQuestionId) => {
    const request = { params: { questionId }, payload: { neighborId, direction } }

    void toast.promise(mutation.mutateAsync(request), {
      loading: { title: m['content.saving']() },
      success: { title: m['oralContent.orderSaved']() },
      error: { title: m['oralContent.orderFailed']() },
    })
  }

  const moveUp = () => previousQuestionId && move('before', previousQuestionId)

  const moveDown = () => nextQuestionId && move('after', nextQuestionId)

  return (
    <div className="flex gap-1">
      <Button
        variant="ghost"
        size="icon-md"
        aria-label={m['content.moveUp']()}
        disabled={mutation.isPending || !previousQuestionId}
        onClick={moveUp}
      >
        <ArrowUp />
      </Button>
      <Button
        variant="ghost"
        size="icon-md"
        aria-label={m['content.moveDown']()}
        disabled={mutation.isPending || !nextQuestionId}
        onClick={moveDown}
      >
        <ArrowDown />
      </Button>
    </div>
  )
}
