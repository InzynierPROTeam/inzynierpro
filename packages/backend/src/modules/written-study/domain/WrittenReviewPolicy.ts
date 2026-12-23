import type { LearningEventId } from '@inzpro/domain/modules/learning/review'
import {
  againRating,
  goodRating,
  hardRating,
  type ReviewRating,
} from '@inzpro/domain/modules/learning/review'
import { Array as Arr, DateTime, Option, Order, Schema } from 'effect'
import { type ReviewCard, studyDayOf } from '~backend/modules/learning/public.js'

export const noAssistance = 'none'

export const noteAssistance = 'note'

export const explanationAssistance = 'explanation'

export const assistanceLevels = [noAssistance, noteAssistance, explanationAssistance] as const

export const AssistanceLevel = Schema.Literals(assistanceLevels)

export type AssistanceLevel = typeof AssistanceLevel.Type

export const writtenReviewRulesVersion = 'written-1/fsrs-7'

export type ReviewEvent = {
  readonly id: LearningEventId
  readonly answeredAt: DateTime.Utc
  readonly isCorrect: boolean
  readonly assistance: AssistanceLevel
}

export type ReviewProjection = {
  readonly card: ReviewCard
  readonly learningEventId: LearningEventId
}

export type ScheduleReview = (
  card: Option.Option<ReviewCard>,
  rating: ReviewRating,
  at: DateTime.Utc,
) => ReviewCard

export const answerAssistance = (opened: {
  readonly explanationOpenedAt: Option.Option<DateTime.Utc>
  readonly noteOpenedAt: Option.Option<DateTime.Utc>
}): AssistanceLevel => {
  if (Option.isSome(opened.explanationOpenedAt)) {
    return explanationAssistance
  }

  return Option.isSome(opened.noteOpenedAt) ? noteAssistance : noAssistance
}

export const writtenReviewRating = (answer: {
  readonly isCorrect: boolean
  readonly assistance: AssistanceLevel
  readonly isNewCard: boolean
  readonly isFirstAnswerOfStudyDay: boolean
  readonly isOlderThanReview: boolean
}): Option.Option<ReviewRating> => {
  if (!answer.isCorrect) {
    return Option.some(againRating)
  }

  if (answer.isOlderThanReview || !answer.isFirstAnswerOfStudyDay) {
    return Option.none()
  }

  switch (answer.assistance) {
    case noAssistance:
      return Option.some(goodRating)
    case explanationAssistance:
      return answer.isNewCard ? Option.some(againRating) : Option.none()
    default:
      return Option.some(hardRating)
  }
}

const inRecordingOrder = Order.mapInput(Order.String, (event: ReviewEvent) => event.id)

export const replayReviews = (
  events: ReadonlyArray<ReviewEvent>,
  schedule: ScheduleReview,
): Option.Option<ReviewProjection> => {
  let projection = Option.none<ReviewProjection>()
  const answeredStudyDays = new Set<number>()

  for (const event of Arr.sort(events, inRecordingOrder)) {
    const studyDay = studyDayOf(event.answeredAt).start.epochMilliseconds
    const card = Option.map(projection, ({ card: current }) => current)

    const newerReviewAt = card.pipe(
      Option.flatMap(({ lastReviewAt }) => lastReviewAt),
      Option.filter(DateTime.isGreaterThan(event.answeredAt)),
    )

    const rating = writtenReviewRating({
      isCorrect: event.isCorrect,
      assistance: event.assistance,
      isNewCard: Option.isNone(card),
      isFirstAnswerOfStudyDay: !answeredStudyDays.has(studyDay),
      isOlderThanReview: Option.isSome(newerReviewAt),
    })

    answeredStudyDays.add(studyDay)

    if (Option.isSome(rating)) {
      projection = Option.some({
        card: schedule(
          card,
          rating.value,
          Option.getOrElse(newerReviewAt, () => event.answeredAt),
        ),
        learningEventId: event.id,
      })
    }
  }

  return projection
}
