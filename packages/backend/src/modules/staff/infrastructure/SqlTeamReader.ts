import {
  accountActor,
  bootstrapActor,
  deletedActor,
  seedActor,
} from '@inzpro/domain/modules/staff/staff-access-change'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { mapOffsetPage } from '~backend/database/OffsetPagination.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { TeamReader } from '../application/TeamReader.js'
import type { AccessHistoryEntry, StaffActivityActor, TeamMember } from '../domain/StaffModel.js'
import { type activityRecord, makeTeamStatements, type memberAccount } from './TeamStatements.js'

type ActorRecord = Pick<
  typeof activityRecord.Result.Type,
  'actorUserId' | 'actorName' | 'actorEmail'
>

const activityActor = (
  row: ActorRecord,
  kind: typeof accountActor | typeof bootstrapActor,
): StaffActivityActor => {
  if (kind === bootstrapActor) {
    return { kind }
  }

  if (row.actorUserId === null || row.actorName === null || row.actorEmail === null) {
    return { kind: deletedActor }
  }

  return {
    kind: accountActor,
    userId: row.actorUserId,
    name: row.actorName,
    email: row.actorEmail,
  }
}

export const layer = Layer.effect(
  TeamReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeTeamStatements(sql)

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
      activity: Effect.fn('TeamReader.activity')(function* (request) {
        const filter = { actorId: request.actorId }

        const page = yield* statements.paginateActivity(filter, request)

        return mapOffsetPage(page, row => ({
          id: row.id,
          operation: row.operation,
          targetId: row.targetId,
          actor: activityActor(row, row.actorKind),
          occurredAt: row.occurredAt,
        }))
      }, InfrastructureError.wrap('TeamReader')),
      members: Effect.fn('TeamReader.members')(function* (request) {
        const filter = { search: request.search ?? '' }

        const page = yield* statements.paginateMembers(filter, request)

        return { ...page, data: yield* withPermissions(page.data) }
      }, InfrastructureError.wrap('TeamReader')),
      member: Effect.fn('TeamReader.member')(function* (userId) {
        const account = yield* statements.findMember(userId)

        return Arr.head(yield* withPermissions(Option.toArray(account)))
      }, InfrastructureError.wrap('TeamReader')),
      accessHistory: Effect.fn('TeamReader.accessHistory')(function* (userId, request) {
        const page = yield* statements.paginateHistory(userId, request)

        return mapOffsetPage(page, (row): AccessHistoryEntry => ({
          id: row.id,
          item: row.item,
          change: row.change,
          actor:
            row.actorKind === seedActor ? { kind: seedActor } : activityActor(row, row.actorKind),
          changedAt: row.changedAt,
        }))
      }, InfrastructureError.wrap('TeamReader')),
    })
  }),
)
