import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { ProgressReader } from '../../application/ports/ProgressReader.js'
import { makeProgressReadStatements } from './ProgressReadStatements.js'

export const layer = Layer.effect(
  ProgressReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeProgressReadStatements(sql)

    return ProgressReader.of({
      learningXp: Effect.fn('Gamification.SqlProgressReader.learningXp')(function* (userId) {
        const rows = yield* statements.findLearningXp(userId)

        return {
          total: rows[0]?.total ?? LearningXp.make(0),
          badges: rows.flatMap(({ code, earnedAt }) =>
            code === null || earnedAt === null ? [] : [{ code, earnedAt }],
          ),
        }
      }, InfrastructureError.wrap('ProgressReader')),
      streakState: Effect.fn('Gamification.SqlProgressReader.streakState')(function* (
        userId,
        today,
      ) {
        const { currentStreak, longestStreak, lastQualifyingDay, ...state } =
          yield* statements.findStreakState({ userId, today })

        return {
          ...state,
          record: Option.all({
            currentStreak: Option.fromNullOr(currentStreak),
            longestStreak: Option.fromNullOr(longestStreak),
            lastQualifyingDay: Option.fromNullOr(lastQualifyingDay),
          }),
        }
      }, InfrastructureError.wrap('ProgressReader')),
      xpHistory: Effect.fn('Gamification.SqlProgressReader.xpHistory')(function* (userId, request) {
        const page = yield* statements.paginateXpHistory({ userId }, request)

        return mapCursorPage(page, ({ badgeKey: _badgeKey, ...entry }) => entry)
      }, InfrastructureError.wrap('ProgressReader')),
    })
  }),
)
