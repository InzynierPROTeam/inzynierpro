import { useMutation } from '@tanstack/react-query'
import { setOralQuestionPaths } from '~admin/features/oralContent/actions'

import { useInvalidateOralQuestion } from './useInvalidateOralQuestion'

export const useSetOralQuestionPaths = () => {
  const invalidateQuestion = useInvalidateOralQuestion()

  return useMutation({
    mutationKey: ['setOralQuestionPaths'],
    mutationFn: setOralQuestionPaths,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
