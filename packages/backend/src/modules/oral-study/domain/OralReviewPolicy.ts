import {
  againRating,
  goodRating,
  hardRating,
  type ReviewRating,
} from '@inzpro/domain/modules/learning/review'
import {
  hardSelfAssessment,
  mediumSelfAssessment,
  type OralSelfAssessment,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Array as Arr, Data, type DateTime, Option, Order } from 'effect'
import { type ReviewCard, studyDayOf } from '~backend/modules/learning/public.js'

export const oralReviewRulesVersion = 'oral-1/fsrs-7'

export type ReviewEvent = Data.TaggedEnum<{
  SelfAssessment: {
    readonly selfAssessment: OralSelfAssessment
    readonly answeredAt: DateTime.Utc
  }
  QuizAnswer: {
    readonly isCorrect: boolean
    readonly answeredAt: DateTime.Utc
  }
}>

export const ReviewEvent = Data.taggedEnum<ReviewEvent>()

export type ScheduleReview = (
  card: Option.Option<ReviewCard>,
  rating: ReviewRating,
  at: DateTime.Utc,
) => ReviewCard

export const selfAssessmentRating = (answer: {
  readonly selfAssessment: OralSelfAssessment
  readonly isFirstAnswerOfStudyDay: boolean
}): Option.Option<ReviewRating> => {
  if (answer.selfAssessment === hardSelfAssessment) {
    return Option.some(againRating)
  }

  if (!answer.isFirstAnswerOfStudyDay) {
    return Option.none()
  }

  return Option.some(answer.selfAssessment === mediumSelfAssessment ? hardRating : goodRating)
}

export const quizAnswerRating = (isCorrect: boolean): Option.Option<ReviewRating> =>
  isCorrect ? Option.none() : Option.some(againRating)

const inAnswerOrder = Order.mapInput(
  Order.Number,
  (event: ReviewEvent) => event.answeredAt.epochMilliseconds,
)

export const replayReviews = (
  events: ReadonlyArray<ReviewEvent>,
  schedule: ScheduleReview,
): Option.Option<ReviewCard> => {
  let card = Option.none<ReviewCard>()
  const assessedStudyDays = new Set<number>()

  for (const event of Arr.sort(events, inAnswerOrder)) {
    const rating = ReviewEvent.$match(event, {
      SelfAssessment: ({ selfAssessment, answeredAt }) => {
        const studyDay = studyDayOf(answeredAt).start.epochMilliseconds
        const isFirstAnswerOfStudyDay = !assessedStudyDays.has(studyDay)

        assessedStudyDays.add(studyDay)

        return selfAssessmentRating({ selfAssessment, isFirstAnswerOfStudyDay })
      },
      QuizAnswer: ({ isCorrect }) => quizAnswerRating(isCorrect),
    })

    if (Option.isSome(rating)) {
      card = Option.some(schedule(card, rating.value, event.answeredAt))
    }
  }

  return card
}
