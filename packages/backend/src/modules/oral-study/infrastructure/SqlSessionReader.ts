import {
  recollectionRegionalSource,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import type { OralStudyReader } from '~backend/modules/oral-study/application/OralStudyReader.js'
import type { OralSessionQuestion } from '~backend/modules/oral-study/domain/OralStudySessionModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeSessionStatements, type SessionQuestionRow } from './SessionStatements.js'

type SessionReader = Pick<
  OralStudyReader['Service'],
  | 'unfinishedFavoritesSession'
  | 'unfinishedSession'
  | 'latestSession'
  | 'latestUnfinishedSession'
  | 'session'
  | 'sessionQuestion'
  | 'nextOpenPosition'
  | 'sessionResultCounts'
  | 'sessionResults'
>

const toSessionQuestion = ({
  selfAssessment,
  assessedAt,
  noteText,
  noteUpdatedAt,
  noteRefersToEarlierWording,
  hasRecollectionLink,
  hasOfficialLink,
  ...question
}: typeof SessionQuestionRow.Type): OralSessionQuestion => ({
  ...question,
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
  selfAssessment:
    selfAssessment === null || assessedAt === null
      ? Option.none()
      : Option.some({ value: selfAssessment, assessedAt }),
})

export const oralSessionReader = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  const statements = makeSessionStatements(sql)

  return {
    unfinishedFavoritesSession: Effect.fn('OralStudyReader.unfinishedFavoritesSession')(
      (userId, pathId, categoryId) =>
        statements.findUnfinishedFavorites({ userId, pathId, categoryId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    unfinishedSession: Effect.fn('OralStudyReader.unfinishedSession')(
      (userId, pathId, categoryId) => statements.findUnfinished({ userId, pathId, categoryId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    latestSession: Effect.fn('OralStudyReader.latestSession')(
      (userId, pathId, categoryId) => statements.findLatest({ userId, pathId, categoryId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    latestUnfinishedSession: Effect.fn('OralStudyReader.latestUnfinishedSession')(
      (userId, pathId) => statements.findLatestUnfinished({ userId, pathId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    session: Effect.fn('OralStudyReader.session')(
      (userId, pathId, sessionId) => statements.findSession({ userId, pathId, sessionId }),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    sessionQuestion: Effect.fn('OralStudyReader.sessionQuestion')(function* (
      userId,
      pathId,
      sessionId,
      position,
      districtChamberId,
    ) {
      const found = yield* statements.findQuestion({
        userId,
        pathId,
        sessionId,
        position,
        districtChamberId,
      })

      return Option.map(found, toSessionQuestion)
    }, InfrastructureError.wrap('OralStudyReader')),
    nextOpenPosition: Effect.fn('OralStudyReader.nextOpenPosition')(function* (
      sessionId,
      position,
    ) {
      const found = yield* statements.findNextOpenPosition({ sessionId, position })

      return Option.map(found, ({ position: next }) => next)
    }, InfrastructureError.wrap('OralStudyReader')),
    sessionResultCounts: Effect.fn('OralStudyReader.sessionResultCounts')(
      sessionId => statements.findResultCounts(sessionId),
      InfrastructureError.wrap('OralStudyReader'),
    ),
    sessionResults: Effect.fn('OralStudyReader.sessionResults')(function* (
      userId,
      pathId,
      sessionId,
      req,
    ) {
      return yield* statements.paginateResults({ userId, pathId, sessionId }, req)
    }, InfrastructureError.wrap('OralStudyReader')),
  } satisfies SessionReader
})
