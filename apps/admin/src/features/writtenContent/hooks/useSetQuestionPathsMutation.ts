import { useMutation } from '@tanstack/react-query'
import { useInvalidateWrittenQuestion } from '~admin/features/content/hooks/useInvalidateWrittenQuestion'
import { setWrittenQuestionPaths } from '~admin/features/writtenContent/actions'

export const useSetQuestionPathsMutation = () => {
  const invalidateQuestion = useInvalidateWrittenQuestion()

  return useMutation({
    mutationKey: ['setWrittenQuestionPaths'],
    mutationFn: setWrittenQuestionPaths,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
