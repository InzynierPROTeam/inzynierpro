import { describe, expect, it } from '@effect/vitest'
import { StaffAccessChangeId } from '@inzpro/domain/modules/staff/staff-access-change'
import { DateTime, Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { TeamMemberNotFound } from '../domain/StaffErrors.js'
import * as StaffPorts from '../testing/StaffPorts.js'
import { emptyPage } from '../testing/TeamPages.js'
import * as ListAccessHistoryQuery from './ListAccessHistoryQuery.js'
import { TeamReader } from './ports/TeamReader.js'

const change = {
  id: StaffAccessChangeId.make('0190a000-0000-7000-8000-000000000009'),
  item: 'staff' as const,
  change: 'added' as const,
  changedAt: DateTime.makeUnsafe('2026-11-13T08:00:00.000Z'),
}

const member = {
  userId: StaffPorts.member,
  name: 'Jan Kowalski',
  email: StaffPorts.emailOf('member'),
  image: Option.none(),
  ...StaffPorts.memberAccess,
}

const environment = Layer.merge(
  StaffPorts.staffServices(makeJournal()),
  Layer.mock(TeamReader)({
    findMember: userId =>
      Effect.succeed(userId === member.userId ? Option.some(member) : Option.none()),
    findAccessHistoryPage: () =>
      Effect.succeed({
        ...emptyPage,
        data: [{ ...change, actorKind: 'account' as const, actorAccount: Option.none() }],
      }),
  }),
)

describe('ListAccessHistoryQuery', () => {
  it.effect('shows who made each change of a member', () =>
    Effect.gen(function* () {
      const history = yield* ListAccessHistoryQuery.execute({
        actorId: StaffPorts.manager,
        userId: StaffPorts.member,
        page: {},
      })

      expect(history.data).toEqual([{ ...change, actor: { kind: 'deleted' } }])
    }).pipe(Effect.provide(environment)),
  )

  it.effect('has no history for someone who was never in the team', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        ListAccessHistoryQuery.execute({
          actorId: StaffPorts.manager,
          userId: StaffPorts.learner,
          page: {},
        }),
      )

      expect(failure).toEqual(new TeamMemberNotFound())
    }).pipe(Effect.provide(environment)),
  )
})
