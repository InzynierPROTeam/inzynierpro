import type {
  AnswerOralQuizCheckError,
  AnswerOralQuizCheckRequest,
} from '@inzpro/api-client/modules/oral-study'
import type { OralSessionQuizState } from '@inzpro/api-contracts/modules/oral-study/responses'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { oralStudyKeys } from '@inzpro/queries/modules/oral-study/keys'
import {
  oralQuizChecksInfiniteQueryOptions,
  oralSessionQuizQueryOptions,
} from '@inzpro/queries/modules/oral-study/queries'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Match } from 'effect'
import { useCollectLearningRewards } from '~platform/features/learningXp/hooks/useCollectLearningRewards'
import { checkOralQuizAnswer } from '~platform/features/oralSessionQuiz/actions'
import { useRefreshStreak } from '~platform/features/streak/hooks/useRefreshStreak'
import { apiHttpClient } from '~platform/lib/api-client'

const quizQueries = (userId: UserId, { params }: AnswerOralQuizCheckRequest) => {
  const sessionParams = {
    qualificationPathId: params.qualificationPathId,
    sessionId: params.sessionId,
  }

  return {
    quiz: oralSessionQuizQueryOptions(apiHttpClient, userId, { params: sessionParams }),
    checks: oralQuizChecksInfiniteQueryOptions(apiHttpClient, userId, {
      params: sessionParams,
      query: {},
    }),
  }
}

export const useAnswerOralQuizCheckMutation = (userId: UserId) => {
  const client = useQueryClient()
  const collectRewards = useCollectLearningRewards(userId)
  const refreshStreak = useRefreshStreak(userId)

  return useMutation({
    mutationFn: checkOralQuizAnswer,
    onSuccess: (result, req) => {
      const { quiz, checks } = quizQueries(userId, req)
      const state: OralSessionQuizState = { quiz: result.quiz, availableFormats: [] }

      client.setQueryData(quiz.queryKey, state)
      collectRewards(result, true)
      client.setQueryData(checks.queryKey, current =>
        current === undefined
          ? current
          : {
              ...current,
              pages: current.pages.map(page => ({
                ...page,
                data: page.data.map(check =>
                  check.position === result.check.position ? result.check : check,
                ),
              })),
            },
      )
    },
    onError: async (error: AnswerOralQuizCheckError, req) => {
      const { quiz, checks } = quizQueries(userId, req)

      toast({
        type: 'error',
        title: Match.value(error).pipe(
          Match.tag(
            'OralQuizCheckAlreadyAnswered',
            () => 'Odpowiedź na to pytanie została już sprawdzona.',
          ),
          Match.tag('OralQuizCheckWithdrawn', () => 'To pytanie zostało wycofane.'),
          Match.orElse(() => 'Nie udało się sprawdzić odpowiedzi. Spróbuj ponownie.'),
        ),
      })
      await Promise.all([client.invalidateQueries(quiz), client.invalidateQueries(checks)])
    },
    onSettled: (_result, _error, { params }) =>
      Promise.all([
        client.invalidateQueries({
          queryKey: oralStudyKeys.oralQuestionDetails(userId, params.qualificationPathId),
          refetchType: 'none',
        }),
        client.invalidateQueries({
          queryKey: oralStudyKeys.oralProgress(userId, params.qualificationPathId),
        }),
        refreshStreak(),
      ]),
  })
}
