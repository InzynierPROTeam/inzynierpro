import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { cardStates, scheduleStatuses } from '@inzpro/domain/modules/learning/review'
import { Schema } from 'effect'

export const ReviewCard = Schema.Struct({
  dueAt: DateTimeUtc,
  lastReviewAt: Schema.OptionFromNullOr(DateTimeUtc),
  stability: Schema.Finite,
  stabilityFast: Schema.Finite,
  difficulty: Schema.Finite,
  state: Schema.Literals(cardStates),
  scheduleStatus: Schema.Literals(scheduleStatuses),
  reps: Schema.Int,
  lapses: Schema.Int,
  scheduledDays: Schema.Finite,
  learningStep: Schema.Int,
})

export type ReviewCard = typeof ReviewCard.Type
