import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { useInvalidateWork } from '~admin/features/work/hooks/useInvalidateWork'
import { useOfferWorkClosure } from '~admin/features/work/hooks/useOfferWorkClosure'
import { publishWrittenDraft } from '~admin/features/writtenContent/actions'

export const usePublishDraftMutation = (onPublished: VoidFunction) => {
  const offerClosure = useOfferWorkClosure()
  const invalidateWork = useInvalidateWork()
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['publishWrittenDraft'],
    mutationFn: publishWrittenDraft,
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
