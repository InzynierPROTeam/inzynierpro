import { Option } from 'effect'

import { LearningRoundNumber, type LearningRoundProgress } from './LearningRound.js'

export const isLearningRoundComplete = (progress: LearningRoundProgress) =>
  progress.questionCount > 0 && progress.coveredQuestionCount >= progress.questionCount

export const currentLearningRound = (progress: LearningRoundProgress): LearningRoundNumber =>
  isLearningRoundComplete(progress) ? LearningRoundNumber.make(progress.round + 1) : progress.round

export const isNewLearningRound = (progress: LearningRoundProgress) =>
  isLearningRoundComplete(progress) || (progress.round > 1 && progress.coveredQuestionCount === 0)

export const roundToClose = (progress: LearningRoundProgress) => {
  const next = currentLearningRound(progress)

  return next === progress.round ? Option.none() : Option.some({ round: progress.round, next })
}
