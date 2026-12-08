import type {
  OralSessionQuiz,
  OralSessionQuizState,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { knowledgeCheckFormatValues } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { getRouteApi } from '@tanstack/react-router'

export const oralSessionQuizRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_oralValid/ustny/sesja/$sessionId/podsumowanie',
)

export const supportedKnowledgeCheckFormats = knowledgeCheckFormatValues

export const startedQuizOffer = 'started'
export const availableQuizOffer = 'available'

export type QuizOffer =
  | { readonly kind: typeof startedQuizOffer; readonly quiz: OralSessionQuiz }
  | { readonly kind: typeof availableQuizOffer }

export const quizOfferOf = (state: OralSessionQuizState | null): QuizOffer | null => {
  if (state === null) {
    return null
  }

  if (state.quiz !== null) {
    return { kind: startedQuizOffer, quiz: state.quiz }
  }

  return state.availableFormats.some(format => supportedKnowledgeCheckFormats.includes(format))
    ? { kind: availableQuizOffer }
    : null
}
