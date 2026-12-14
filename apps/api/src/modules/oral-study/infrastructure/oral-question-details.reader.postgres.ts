import {
  recollectionRegionalSource,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { studyDayOf } from '~api/modules/learning/domain/study-day.rules.js'
import { toStudyReadError } from '~api/modules/oral-study/application/errors.js'
import type { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'
import type { OralQuestionDetails } from '~api/modules/oral-study/domain/oral-question-details.model.js'

import {
  makeQuestionDetailsStatements,
  type QuestionDetailsRow,
} from './oral-question-details.statements.postgres.js'

type QuestionDetailsReader = Pick<OralStudyReader['Service'], 'questionDetails'>

const toQuestionDetails = ({
  hardCount,
  mediumCount,
  easyCount,
  hasEarlierAttempts,
  lastAnsweredAt,
  lastRating,
  reviewAvailableAt,
  noteText,
  noteUpdatedAt,
  noteRefersToEarlierWording,
  hasRecollectionLink,
  hasOfficialLink,
  ...details
}: typeof QuestionDetailsRow.Type): OralQuestionDetails => ({
  ...details,
  learning: {
    hardCount,
    mediumCount,
    easyCount,
    hasEarlierAttempts,
    lastSelfAssessment:
      lastAnsweredAt === null || lastRating === null
        ? Option.none()
        : Option.some({ answeredAt: lastAnsweredAt, rating: lastRating }),
    reviewAvailableAt: Option.fromNullOr(reviewAvailableAt),
  },
  myChamberSourceKinds: regionalSourceKindValues.filter(kind =>
    kind === recollectionRegionalSource ? hasRecollectionLink : hasOfficialLink,
  ),
  note:
    noteText === null || noteUpdatedAt === null || noteRefersToEarlierWording === null
      ? Option.none()
      : Option.some({
          text: noteText,
          updatedAt: noteUpdatedAt,
          refersToEarlierWording: noteRefersToEarlierWording,
        }),
})

export const oralQuestionDetailsReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeQuestionDetailsStatements(sql)

  return {
    questionDetails: Effect.fn('OralStudyReader.questionDetails')(function* (
      userId,
      pathId,
      questionId,
      districtChamberId,
      now,
    ) {
      const found = yield* statements.findDetails({
        userId,
        pathId,
        questionId,
        districtChamberId,
        today: studyDayOf(now),
      })

      return Option.map(found, toQuestionDetails)
    }, toStudyReadError),
  } satisfies QuestionDetailsReader
})
