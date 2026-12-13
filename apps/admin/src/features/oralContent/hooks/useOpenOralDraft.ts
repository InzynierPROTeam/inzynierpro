import { useMutation } from '@tanstack/react-query'
import { openOralDraft } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useOpenOralDraft = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['openOralDraft'],
    mutationFn: openOralDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
  })
}
