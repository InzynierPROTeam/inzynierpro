import {
  recollectionRegionalSource,
  regionalSourceKindValues,
} from '@inzpro/domain/modules/learning-content/regional-question-link'
import { Effect, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toStudyReadError } from '~api/modules/oral-study/application/errors.js'
import type { OralStudyReader } from '~api/modules/oral-study/application/oral-study.reader.js'
import type { OralSessionQuestion } from '~api/modules/oral-study/domain/oral-study-session.model.js'

import { makeSessionStatements, type SessionQuestionRow } from './session.statements.postgres.js'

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
      toStudyReadError,
    ),
    unfinishedSession: Effect.fn('OralStudyReader.unfinishedSession')(
      (userId, pathId, categoryId) => statements.findUnfinished({ userId, pathId, categoryId }),
      toStudyReadError,
    ),
    latestSession: Effect.fn('OralStudyReader.latestSession')(
      (userId, pathId, categoryId) => statements.findLatest({ userId, pathId, categoryId }),
      toStudyReadError,
    ),
    latestUnfinishedSession: Effect.fn('OralStudyReader.latestUnfinishedSession')(
      (userId, pathId) => statements.findLatestUnfinished({ userId, pathId }),
      toStudyReadError,
    ),
    session: Effect.fn('OralStudyReader.session')(
      (userId, pathId, sessionId) => statements.findSession({ userId, pathId, sessionId }),
      toStudyReadError,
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
    }, toStudyReadError),
    nextOpenPosition: Effect.fn('OralStudyReader.nextOpenPosition')(function* (
      sessionId,
      position,
    ) {
      const found = yield* statements.findNextOpenPosition({ sessionId, position })

      return Option.map(found, ({ position: next }) => next)
    }, toStudyReadError),
    sessionResultCounts: Effect.fn('OralStudyReader.sessionResultCounts')(
      sessionId => statements.findResultCounts(sessionId),
      toStudyReadError,
    ),
    sessionResults: Effect.fn('OralStudyReader.sessionResults')(function* (
      userId,
      pathId,
      sessionId,
      req,
    ) {
      return yield* statements.paginateResults({ userId, pathId, sessionId }, req)
    }, toStudyReadError),
  } satisfies SessionReader
})
