import {
  recollectionRegionalSource,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import type { OralQuestionDetails } from '~backend/modules/oral-study/domain/OralQuestionDetailsModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  makeQuestionDetailsStatements,
  type QuestionDetailsRow,
} from './OralQuestionDetailsStatements.js'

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
      today,
    ) {
      const found = yield* statements.findDetails({
        userId,
        pathId,
        questionId,
        districtChamberId,
        today,
      })

      return Option.map(found, toQuestionDetails)
    }, InfrastructureError.wrap('OralStudyReader')),
  } satisfies QuestionDetailsReader
})
