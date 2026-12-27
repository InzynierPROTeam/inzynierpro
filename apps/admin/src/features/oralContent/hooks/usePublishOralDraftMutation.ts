import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { publishOralDraft } from '~admin/features/oralContent/actions'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'
import { useOfferWorkClosure } from '~admin/features/work/hooks/useOfferWorkClosure'

export const usePublishOralDraftMutation = (onPublished: VoidFunction) => {
  const offerClosure = useOfferWorkClosure()
  const invalidateWork = useInvalidateWork()
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['publishOralDraft'],
    mutationFn: publishOralDraft,
    onSuccess: async ({ workItemId }, { params }) => {
      onPublished()
      await invalidateQuestion(params.questionId)

      if (workItemId !== null) {
        await offerClosure(workItemId, params.revisionId)
      } else {
        await invalidateWork()
      }
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
