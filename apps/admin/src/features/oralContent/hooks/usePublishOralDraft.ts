import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { publishOralDraft } from '~admin/features/oralContent/actions'
import { useOfferWorkClosure } from '~admin/features/work/hooks/useOfferWorkClosure'

export const usePublishOralDraft = (onPublished: VoidFunction) => {
  const offerClosure = useOfferWorkClosure()
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['publishOralDraft'],
    mutationFn: publishOralDraft,
    onSuccess: async ({ workItemId }, { params }) => {
      onPublished()
      await invalidateQuestion(params.questionId)

      if (workItemId !== null) {
        await offerClosure(workItemId, params.revisionId)
      }
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
