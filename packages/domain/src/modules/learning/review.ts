import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const studyMode = 'study'
export const reviewMode = 'review'
export const favoritesMode = 'favourites'
export const examMode = 'exam'

export const learningModes = [studyMode, reviewMode, favoritesMode, examMode] as const

export const LearningMode = Schema.Literals(learningModes)

export type LearningMode = typeof LearningMode.Type

export const againRating = 'again'
export const hardRating = 'hard'
export const goodRating = 'good'

export const reviewRatings = [againRating, hardRating, goodRating] as const

export const ReviewRating = Schema.Literals(reviewRatings)

export type ReviewRating = typeof ReviewRating.Type

export const newCardState = 0
export const learningCardState = 1
export const reviewCardState = 2
export const relearningCardState = 3

export const cardStates = [
  newCardState,
  learningCardState,
  reviewCardState,
  relearningCardState,
] as const

export const newSchedule = 'new'
export const learningSchedule = 'learning'
export const reviewSchedule = 'review'

export const scheduleStatuses = [newSchedule, learningSchedule, reviewSchedule] as const

export const LearningEventId = Uuid.pipe(Schema.brand('LearningEventId'))

export type LearningEventId = typeof LearningEventId.Type
