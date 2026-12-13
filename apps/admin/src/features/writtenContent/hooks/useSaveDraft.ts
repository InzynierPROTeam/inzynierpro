import { useMutation } from '@tanstack/react-query'
import { saveWrittenDraft } from '~admin/features/writtenContent/actions'

import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useSaveDraft = () => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['saveWrittenDraft'],
    mutationFn: saveWrittenDraft,
    onSuccess: draft => invalidateQuestion(draft.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
