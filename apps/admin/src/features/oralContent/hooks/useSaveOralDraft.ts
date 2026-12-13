import { useMutation } from '@tanstack/react-query'
import { saveOralDraft } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useSaveOralDraft = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['saveOralDraft'],
    mutationFn: saveOralDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
