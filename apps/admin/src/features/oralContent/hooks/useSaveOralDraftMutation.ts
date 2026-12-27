import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { saveOralDraft } from '~admin/features/oralContent/actions'

export const useSaveOralDraftMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['saveOralDraft'],
    mutationFn: saveOralDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
