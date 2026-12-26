import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { TeamReader } from '../../application/ports/TeamReader.js'
import type { ActorAccount, TeamMember } from '../../domain/TeamMember.js'
import {
  type activityRecord,
  makeTeamReadStatements,
  type memberAccount,
} from './TeamReadStatements.js'

type ActorColumns = Pick<
  typeof activityRecord.Result.Type,
  'actorUserId' | 'actorName' | 'actorEmail'
>

const actorAccount = ({
  actorUserId,
  actorName,
  actorEmail,
}: ActorColumns): Option.Option<ActorAccount> =>
  actorUserId === null || actorName === null || actorEmail === null
    ? Option.none()
    : Option.some({ userId: actorUserId, name: actorName, email: actorEmail })

export const layer = Layer.effect(
  TeamReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeTeamReadStatements(sql)

    const withPermissions = Effect.fnUntraced(function* (
      accounts: ReadonlyArray<typeof memberAccount.Result.Type>,
    ) {
      const userIds = accounts.map(({ userId }) => userId)

      const permissions = Arr.isReadonlyArrayNonEmpty(userIds)
        ? yield* statements.findPermissions(userIds)
        : []

      return accounts.map((account): TeamMember => ({
        ...account,
        permissions: permissions
          .filter(({ userId }) => userId === account.userId)
          .map(({ permission }) => permission),
      }))
    })

    return TeamReader.of({
      findMemberPage: Effect.fn('Staff.SqlTeamReader.findMemberPage')(function* (request) {
        const page = yield* statements.paginateMembers({ search: request.search ?? '' }, request)

        return { ...page, data: yield* withPermissions(page.data) }
      }, InfrastructureError.wrap('TeamReader')),
      findMember: Effect.fn('Staff.SqlTeamReader.findMember')(function* (userId) {
        const account = yield* statements.findMember(userId)

        return Arr.head(yield* withPermissions(Option.toArray(account)))
      }, InfrastructureError.wrap('TeamReader')),
      findActivityPage: Effect.fn('Staff.SqlTeamReader.findActivityPage')(function* (request) {
        const page = yield* statements.paginateActivity({ actorId: request.actorId }, request)

        return mapOffsetPage(page, row => ({
          id: row.id,
          operation: row.operation,
          targetId: row.targetId,
          occurredAt: row.occurredAt,
          actorKind: row.actorKind,
          actorAccount: actorAccount(row),
        }))
      }, InfrastructureError.wrap('TeamReader')),
      findAccessHistoryPage: Effect.fn('Staff.SqlTeamReader.findAccessHistoryPage')(function* (
        userId,
        request,
      ) {
        const page = yield* statements.paginateHistory(userId, request)

        return mapOffsetPage(page, row => ({
          id: row.id,
          item: row.item,
          change: row.change,
          changedAt: row.changedAt,
          actorKind: row.actorKind,
          actorAccount: actorAccount(row),
        }))
      }, InfrastructureError.wrap('TeamReader')),
    })
  }),
)
