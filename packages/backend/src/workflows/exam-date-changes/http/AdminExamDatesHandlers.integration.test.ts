import { expect } from '@effect/vitest'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  chambersManagePermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { examDateChangeNotification } from '@inzpro/domain/modules/notifications/notification'
import { Effect } from 'effect'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const managing: UserAccess = { role: staffRole, permissions: [chambersManagePermission] }

const elsewhere: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const engineers = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

const writtenAt = UtcIsoDateTime.make('2028-05-26T07:00:00.000Z')
const movedTo = UtcIsoDateTime.make('2028-06-02T07:00:00.000Z')

const session = {
  name: 'Sesja do przesunięcia',
  writtenAt,
  isConfirmed: false,
  oralPlanningAt: UtcIsoDateTime.make('2028-06-09T07:00:00.000Z'),
  selectionClosesAt: UtcIsoDateTime.make('2028-06-30T07:00:00.000Z'),
  published: true,
  sourceUrl: 'https://example.org',
}

integration('exam date changes', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('are made only by chamber editors', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(elsewhere)

        const refused = yield* Effect.flip(
          client.AdminExamDates.EditExamSession({
            params: { sessionId: Learners.seededSession },
            payload: session,
          }),
        )

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('tell the learners with that goal about the new written date', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const bystander = yield* Learners.onboardedLearner()

        const { id } = yield* client.AdminChambers.CreateExamSession({
          payload: { ...session, generalChamberId: engineers },
        })

        const learner = yield* Learners.onboardedLearner({
          ...Learners.configuration(),
          examSessionId: id,
        })

        const save = (changes: Partial<typeof session>) =>
          client.AdminExamDates.EditExamSession({
            params: { sessionId: id },
            payload: { ...session, ...changes },
          })

        const notices = (user: typeof learner) =>
          user.client.Notifications.GetNotifications({ query: {} }).pipe(
            Effect.map(page =>
              page.data.filter(notice => notice.kind === examDateChangeNotification),
            ),
          )

        yield* save({ name: 'Sesja po zmianie nazwy' })

        expect(yield* notices(learner)).toEqual([])

        yield* save({ writtenAt: movedTo, isConfirmed: true })

        const [notice, ...rest] = yield* notices(learner)

        const paths = yield* learner.client.Preparation.GetPaths({ query: {} })

        yield* save({
          writtenAt: movedTo,
          isConfirmed: true,
          published: false,
          sourceUrl: 'https://example.org',
        })

        expect(rest).toEqual([])
        expect(notice).toMatchObject({
          examDate: {
            examSessionId: id,
            sessionName: session.name,
            qualificationPathId: learner.pathId,
            writtenAt: movedTo,
            isConfirmed: true,
          },
        })
        expect(paths.data[0]?.goal).toMatchObject({
          writtenAt: movedTo,
          sessionIsConfirmed: true,
        })
        expect(yield* notices(learner)).toHaveLength(1)
        expect(yield* notices(bystander)).toEqual([])
      }),
    )
  })
})
