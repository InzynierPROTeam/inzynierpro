import {
  recollectionRegionalSource,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QuestionDetailsReader } from '../../../application/ports/QuestionDetailsReader.js'
import type { QuestionDetails } from '../../../domain/QuestionDetails.js'
import {
  makeQuestionDetailsStatements,
  type QuestionDetailsRow,
} from './QuestionDetailsStatements.js'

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
}: typeof QuestionDetailsRow.Type): QuestionDetails => ({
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

export const layer = Layer.effect(
  QuestionDetailsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeQuestionDetailsStatements(sql)

    return QuestionDetailsReader.of({
      find: Effect.fn('OralStudy.SqlQuestionDetailsReader.find')(function* (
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
      }, InfrastructureError.wrap('QuestionDetailsReader')),
    })
  }),
)
