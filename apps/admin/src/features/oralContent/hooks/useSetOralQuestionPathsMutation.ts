import { useMutation } from '@tanstack/react-query'
import { useInvalidateOralQuestion } from '~admin/features/content/hooks/useInvalidateOralQuestion'
import { setOralQuestionPaths } from '~admin/features/oralContent/actions'

export const useSetOralQuestionPathsMutation = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['setOralQuestionPaths'],
    mutationFn: setOralQuestionPaths,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
