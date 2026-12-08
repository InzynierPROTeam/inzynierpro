import type {
  OralSessionQuiz,
  OralSessionQuizState,
} from '@inzpro/api-contracts/modules/oral-study/responses'
import { supportedKnowledgeCheckFormats } from '~platform/features/oralSession/utils'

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
