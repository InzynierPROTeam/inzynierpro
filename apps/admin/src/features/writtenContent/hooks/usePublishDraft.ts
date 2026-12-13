import { useMutation } from '@tanstack/react-query'
import { publishWrittenDraft } from '~admin/features/writtenContent/actions'

import { useInvalidateQuestion } from './useInvalidateQuestion'

export const usePublishDraft = (onPublished: VoidFunction) => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['publishWrittenDraft'],
    mutationFn: publishWrittenDraft,
    onSuccess: async (_, { params }) => {
      onPublished()
      await invalidateQuestion(params.questionId)
    },
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
