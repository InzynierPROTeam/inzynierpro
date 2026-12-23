import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { XpRepository } from '../application/LearningXpRepository.js'
import { makeXpStatements } from './LearningXpStatements.js'

export const layer = Layer.effect(
  XpRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeXpStatements(sql)

    return XpRepository.of({
      recordAward: Effect.fn('XpRepository.recordAward')(function* (
        { pathId, ...award },
        studyDate,
        dailyLimit,
      ) {
        const recorded = yield* statements.addAwardEvent({
          ...award,
          qualificationPathId: pathId,
          dailyLimit: dailyLimit ?? null,
          studyDate,
        })

        return Option.isSome(recorded)
      }, InfrastructureError.wrap('XpRepository')),
      recordAwards: Effect.fn('XpRepository.recordAwards')(function* (awards) {
        const recorded = yield* statements.addBatchedAwardEvent(
          Arr.map(awards, ({ pathId, ...award }) => ({ ...award, qualificationPathId: pathId })),
        )

        const awardKeys = new Set(recorded.map(({ awardKey }) => awardKey))

        return awards.filter(({ awardKey }) => awardKeys.has(awardKey))
      }, InfrastructureError.wrap('XpRepository')),
      recordBadge: Effect.fn('XpRepository.recordBadge')(function* ({
        pathId,
        badgeCode,
        ...award
      }) {
        const recorded = yield* statements.addBadgeAwardEvent({
          ...award,
          qualificationPathId: pathId,
          badgeCode: Option.some(badgeCode),
        })

        return Option.isSome(recorded)
      }, InfrastructureError.wrap('XpRepository')),
      addPeriodXp: Effect.fn('XpRepository.addPeriodXp')(function* (userId, totals, reachedAt) {
        yield* statements.addPeriodXp(
          Arr.map(totals, ({ kind, key, total }) => ({
            userId,
            periodKind: kind,
            periodKey: key,
            total,
            reachedAt,
          })),
        )
      }, InfrastructureError.wrap('XpRepository')),
      deleteAccountXp: Effect.fn('XpRepository.deleteAccountXp')(function* (userId) {
        yield* statements.deletePeriodXp(userId)
        yield* statements.deleteEvents(userId)
      }, InfrastructureError.wrap('XpRepository')),
    })
  }),
)
