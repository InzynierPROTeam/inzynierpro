import {
  recollectionRegionalSource,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { StudySessionReader } from '../../../application/ports/StudySessionReader.js'
import type { SessionQuestion } from '../../../domain/session/StudySession.js'
import { makeSessionReadStatements, type SessionQuestionRow } from './SessionReadStatements.js'

const toSessionQuestion = ({
  selfAssessment,
  assessedAt,
  noteText,
  noteUpdatedAt,
  noteRefersToEarlierWording,
  hasRecollectionLink,
  hasOfficialLink,
  ...question
}: typeof SessionQuestionRow.Type): SessionQuestion => ({
  ...question,
  myChamberSourceKinds: regionalSourceKindValues.filter(kind =>
    kind === recollectionRegionalSource ? hasRecollectionLink : hasOfficialLink,
  ),
  note: Option.all({
    text: Option.fromNullOr(noteText),
    updatedAt: Option.fromNullOr(noteUpdatedAt),
    refersToEarlierWording: Option.fromNullOr(noteRefersToEarlierWording),
  }),
  selfAssessment: Option.all({
    value: Option.fromNullOr(selfAssessment),
    assessedAt: Option.fromNullOr(assessedAt),
  }),
})

export const layer = Layer.effect(
  StudySessionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSessionReadStatements(sql)

    return StudySessionReader.of({
      find: Effect.fn('OralStudy.SqlStudySessionReader.find')(
        key => statements.findSession(key),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      unfinished: Effect.fn('OralStudy.SqlStudySessionReader.unfinished')(
        (userId, pathId, kind, categoryId) =>
          statements.findUnfinished({ userId, pathId, kind, categoryId }),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      latest: Effect.fn('OralStudy.SqlStudySessionReader.latest')(
        (userId, pathId, kind, categoryId) =>
          statements.findLatest({ userId, pathId, kind, categoryId }),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      latestUnfinished: Effect.fn('OralStudy.SqlStudySessionReader.latestUnfinished')(
        (userId, pathId, kind) => statements.findLatestUnfinished({ userId, pathId, kind }),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      question: Effect.fn('OralStudy.SqlStudySessionReader.question')(function* (
        key,
        position,
        districtChamberId,
      ) {
        const found = yield* statements.findQuestion({ ...key, position, districtChamberId })

        return Option.map(found, toSessionQuestion)
      }, InfrastructureError.wrap('StudySessionReader')),
      results: Effect.fn('OralStudy.SqlStudySessionReader.results')(
        (key, request) => statements.paginateResults(key, request),
        InfrastructureError.wrap('StudySessionReader'),
      ),
      resultCounts: Effect.fn('OralStudy.SqlStudySessionReader.resultCounts')(
        sessionId => statements.findResultCounts(sessionId),
        InfrastructureError.wrap('StudySessionReader'),
      ),
    })
  }),
)
