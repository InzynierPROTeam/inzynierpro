import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { openOralDraft } from '~admin/features/oralContent/actions'

export const useOpenOralDraft = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['openOralDraft'],
    mutationFn: openOralDraft,
    onSuccess: ({ questionId }) => invalidateQuestion(questionId),
  })
}
