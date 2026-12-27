import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { saveWrittenDraft } from '~admin/features/writtenContent/actions'

export const useSaveDraftMutation = () => {
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['saveWrittenDraft'],
    mutationFn: saveWrittenDraft,
    onSuccess: draft => invalidateQuestion(draft.questionId),
    onError: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
