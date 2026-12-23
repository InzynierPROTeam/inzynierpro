import {
  againRating,
  goodRating,
  hardRating,
  type ReviewRating,
} from '@inzpro/domain/modules/learning/review'
import {
  type OralSelfAssessment,
  hardSelfAssessment,
  mediumSelfAssessment,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Option } from 'effect'

export const oralReviewRating = (answer: {
  readonly selfAssessment: OralSelfAssessment
  readonly isFirstAnswerOfStudyDay: boolean
  readonly answersCurrentContent: boolean
}): Option.Option<ReviewRating> => {
  if (!answer.answersCurrentContent) {
    return Option.none()
  }

  if (answer.selfAssessment === hardSelfAssessment) {
    return Option.some(againRating)
  }

  if (!answer.isFirstAnswerOfStudyDay) {
    return Option.none()
  }

  return Option.some(answer.selfAssessment === mediumSelfAssessment ? hardRating : goodRating)
}
