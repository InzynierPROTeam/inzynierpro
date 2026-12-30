import { expect } from '@effect/vitest'
import {
  ChamberRecordNotFound,
  ChamberRecordUsed,
  DistrictChamberCodeExists,
  DistrictChamberOrderExists,
} from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  chambersManagePermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import {
  DistrictChamberId,
  piibMazowieckaDistrictChamberCode,
} from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const anyString: unknown = expect.any(String)

const managing: UserAccess = { role: staffRole, permissions: [chambersManagePermission] }

const elsewhere: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const seededSession = ExamSessionId.make('90000000-0000-7000-8000-000000000001')

const unknownSessionId = ExamSessionId.make('90000000-0000-7000-8000-0000000000ff')

const unknownChamberId = DistrictChamberId.make('51000000-0000-7000-8000-0000000000ff')

const session = {
  name: 'Sesja testowa',
  writtenAt: UtcIsoDateTime.make('2031-05-23T07:00:00.000Z'),
  isConfirmed: false,
  oralPlanningAt: UtcIsoDateTime.make('2031-06-06T07:00:00.000Z'),
  selectionClosesAt: UtcIsoDateTime.make('2031-06-30T21:59:00.000Z'),
  published: false,
  sourceUrl: 'https://example.org',
}

integration('the chamber directory in admin', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('is open only to chamber editors', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(elsewhere)

        const refused = yield* Effect.flip(client.AdminChambers.GetManagedChambers())

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('creates and deletes an exam session nothing refers to', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const { generalChambers } = yield* client.AdminChambers.GetManagedChambers()
        const [chamber] = generalChambers

        if (chamber === undefined) {
          return yield* Effect.die('no general chamber')
        }

        const { id } = yield* client.AdminChambers.CreateExamSession({
          payload: { ...session, generalChamberId: chamber.id },
        })

        const created = yield* client.AdminChambers.GetManagedChambers()

        expect(created.sessions).toContainEqual({
          ...session,
          id,
          generalChamberId: chamber.id,
          checkedAt: anyString,
        })

        yield* client.AdminChambers.CheckExamSession({ params: { sessionId: id } })

        const remove = client.AdminChambers.DeleteExamSession({ params: { sessionId: id } })

        yield* remove

        expect(yield* Effect.flip(remove)).toEqual(new ChamberRecordNotFound())
      }),
    )

    it.effect('refuses to delete what is in use', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const { districtChambers } = yield* client.AdminChambers.GetManagedChambers()

        const chamber = districtChambers.find(
          candidate => candidate.code === piibMazowieckaDistrictChamberCode,
        )

        if (chamber === undefined) {
          return yield* Effect.die('the seed is incomplete')
        }

        const refusedChamber = yield* Effect.flip(
          client.AdminChambers.DeleteDistrictChamber({
            params: { districtChamberId: chamber.id },
          }),
        )

        const refusedSession = yield* Effect.flip(
          client.AdminChambers.DeleteExamSession({ params: { sessionId: seededSession } }),
        )

        expect(refusedChamber).toEqual(new ChamberRecordUsed())
        expect(refusedSession).toEqual(new ChamberRecordUsed())
      }),
    )

    it.effect('keeps district chamber codes and orders unique', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const { districtChambers } = yield* client.AdminChambers.GetManagedChambers()
        const [first, second] = districtChambers

        if (first === undefined || second === undefined) {
          return yield* Effect.die('no district chambers')
        }

        const entry = {
          name: first.name,
          shortName: first.shortName,
          sortOrder: second.sortOrder,
          published: first.published,
          sourceUrl: 'https://example.org',
        }

        const codeTaken = yield* Effect.flip(
          client.AdminChambers.CreateDistrictChamber({
            payload: { ...entry, code: piibMazowieckaDistrictChamberCode },
          }),
        )

        const orderTaken = yield* Effect.flip(
          client.AdminChambers.EditDistrictChamber({
            params: { districtChamberId: first.id },
            payload: entry,
          }),
        )

        const missing = yield* Effect.flip(
          client.AdminChambers.EditDistrictChamber({
            params: { districtChamberId: unknownChamberId },
            payload: entry,
          }),
        )

        expect(codeTaken).toEqual(new DistrictChamberCodeExists())
        expect(orderTaken).toEqual(new DistrictChamberOrderExists())
        expect(missing).toEqual(new ChamberRecordNotFound())
      }),
    )

    it.effect('has no exam session to delete under an unknown id', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)

        const missing = yield* Effect.flip(
          client.AdminChambers.DeleteExamSession({ params: { sessionId: unknownSessionId } }),
        )

        expect(missing).toEqual(new ChamberRecordNotFound())
      }),
    )
  })
})
