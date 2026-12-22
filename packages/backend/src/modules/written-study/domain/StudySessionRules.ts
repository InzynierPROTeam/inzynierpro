import { Effect, Random } from 'effect'
import type { SessionCandidate } from '~backend/modules/written-study/domain/StudySessionModel.js'

export const shuffleAnswerOrders = (candidates: ReadonlyArray<SessionCandidate>) =>
  Effect.forEach(candidates, candidate =>
    Effect.map(Random.shuffle(candidate.answerIds), answerIds => ({ ...candidate, answerIds })),
  )
