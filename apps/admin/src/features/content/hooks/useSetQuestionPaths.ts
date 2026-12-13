import { useMutation } from '@tanstack/react-query'

import { setWrittenQuestionPaths } from '../actions'
import { useInvalidateQuestion } from './useInvalidateQuestion'

export const useSetQuestionPaths = () => {
  const invalidateQuestion = useInvalidateQuestion()

  return useMutation({
    mutationKey: ['setWrittenQuestionPaths'],
    mutationFn: setWrittenQuestionPaths,
    onSuccess: (_, { params }) => invalidateQuestion(params.questionId),
  })
}
