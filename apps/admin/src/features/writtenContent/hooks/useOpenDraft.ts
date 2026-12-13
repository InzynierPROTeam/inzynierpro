import { useMutation } from '@tanstack/react-query'
import { openWrittenDraft } from '~admin/features/writtenContent/actions'

import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useOpenDraft = () => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['openWrittenDraft'],
    mutationFn: openWrittenDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
  })
}
