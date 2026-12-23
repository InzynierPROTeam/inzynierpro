import { LearningRoundNumber, type LearningRoundProgress } from './LearningRound.js'

export const isLearningRoundComplete = (progress: LearningRoundProgress) =>
  progress.questionCount > 0 && progress.coveredQuestionCount >= progress.questionCount

export const currentLearningRound = (progress: LearningRoundProgress): LearningRoundNumber =>
  isLearningRoundComplete(progress) ? LearningRoundNumber.make(progress.round + 1) : progress.round

export const isNewLearningRound = (progress: LearningRoundProgress) =>
  isLearningRoundComplete(progress) || (progress.round > 1 && progress.coveredQuestionCount === 0)
