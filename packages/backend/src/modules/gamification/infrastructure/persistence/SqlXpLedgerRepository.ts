import { Array as Arr, type DateTime, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { XpLedgerRepository } from '../../application/ports/XpLedgerRepository.js'
import type { BadgeXpAward, XpAward } from '../../domain/XpAward.js'
import { makeXpLedgerStatements } from './XpLedgerStatements.js'

const rowOf = (award: XpAward | BadgeXpAward) => {
  const { pathId, userId, amount, reason, awardKey, awardedAt, examSessionId } = award

  return {
    userId,
    amount,
    reason,
    awardKey,
    awardedAt,
    examSessionId,
    qualificationPathId: pathId,
    badgeCode: 'badgeCode' in award ? Option.some(award.badgeCode) : Option.none(),
  }
}

export const layer = Layer.effect(
  XpLedgerRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeXpLedgerStatements(sql)
    const findUserIds = statements.findUserIds()
    const lockPeriodTotals = statements.lockPeriodTotals()

    return XpLedgerRepository.of({
      recordAwards: Effect.fn('SqlXpLedgerRepository.recordAwards')(function* <
        Award extends XpAward | BadgeXpAward,
      >(awards: Arr.NonEmptyReadonlyArray<Award>, recordedAt: DateTime.Utc) {
        const recorded = yield* statements.addAwardEvent(
          Arr.map(awards, award => ({ ...rowOf(award), recordedAt })),
        )

        const awardKeys = new Set(recorded.map(({ awardKey }) => awardKey))

        return awards.filter(({ awardKey }) => awardKeys.has(awardKey))
      }, InfrastructureError.wrap('XpLedgerRepository')),
      recordLimitedAward: Effect.fn('SqlXpLedgerRepository.recordLimitedAward')(function* (
        award,
        limit,
        recordedAt,
      ) {
        const recorded = yield* statements.addLimitedAwardEvent({
          ...rowOf(award),
          recordedAt,
          studyDay: limit.studyDay,
          dailyLimit: limit.awards,
        })

        return Option.isSome(recorded)
      }, InfrastructureError.wrap('XpLedgerRepository')),
      addPeriodXp: Effect.fn('SqlXpLedgerRepository.addPeriodXp')(function* (
        userId,
        totals,
        reachedAt,
      ) {
        yield* statements.addPeriodXp(
          Arr.map(totals, ({ kind, key, total }) => ({
            userId,
            periodKind: kind,
            periodKey: key,
            total,
            reachedAt,
          })),
        )
      }, InfrastructureError.wrap('XpLedgerRepository')),
      periodTotal: Effect.fn('SqlXpLedgerRepository.periodTotal')(function* (userId, period) {
        return yield* statements.findPeriodTotal({ userId, ...period })
      }, InfrastructureError.wrap('XpLedgerRepository')),
      deleteAccount: Effect.fn('SqlXpLedgerRepository.deleteAccount')(function* (userId) {
        yield* statements.deletePeriodXp(userId)
        yield* statements.deleteEvents(userId)
      }, InfrastructureError.wrap('XpLedgerRepository')),
      userIds: findUserIds.pipe(
        Effect.map(Arr.map(({ userId }) => userId)),
        InfrastructureError.wrap('XpLedgerRepository'),
        Effect.withSpan('SqlXpLedgerRepository.userIds'),
      ),
      lockPeriodTotals: lockPeriodTotals.pipe(
        InfrastructureError.wrap('XpLedgerRepository'),
        Effect.withSpan('SqlXpLedgerRepository.lockPeriodTotals'),
      ),
      ledger: Effect.fn('SqlXpLedgerRepository.ledger')(function* (userId) {
        return yield* statements.findLedger(userId)
      }, InfrastructureError.wrap('XpLedgerRepository')),
      periodStandings: Effect.fn('SqlXpLedgerRepository.periodStandings')(function* (userId) {
        const rows = yield* statements.findStandings(userId)

        return rows.map(({ periodKind, periodKey, total, reachedAt }) => ({
          kind: periodKind,
          key: periodKey,
          total,
          reachedAt,
        }))
      }, InfrastructureError.wrap('XpLedgerRepository')),
      replacePeriodStandings: Effect.fn('SqlXpLedgerRepository.replacePeriodStandings')(function* (
        userId,
        standings,
      ) {
        yield* statements.deletePeriodXp(userId)

        if (Arr.isReadonlyArrayNonEmpty(standings)) {
          yield* statements.addPeriodXp(
            Arr.map(standings, ({ kind, key, total, reachedAt }) => ({
              userId,
              periodKind: kind,
              periodKey: key,
              total,
              reachedAt,
            })),
          )
        }
      }, InfrastructureError.wrap('XpLedgerRepository')),
    })
  }),
)
