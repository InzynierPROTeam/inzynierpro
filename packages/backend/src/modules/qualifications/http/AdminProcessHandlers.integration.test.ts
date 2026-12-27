import { expect } from '@effect/vitest'
import { ChamberRecordNotFound } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { ProcessStageCodeExists } from '@inzpro/api-contracts/modules/admin-process/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  chambersManagePermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { ProcessStageCode } from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const managing: UserAccess = { role: staffRole, permissions: [chambersManagePermission] }

const elsewhere: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const params = {
  generalChamberId: GeneralChamberId.make('50000000-0000-7000-8000-000000000001'),
}

const sessionId = ExamSessionId.make('90000000-0000-7000-8000-000000000001')

const stage = {
  code: ProcessStageCode.make('test-stage'),
  name: 'Etap testowy',
  phase: 'formalities' as const,
  description: paragraphs('Opis etapu'),
  sortOrder: 900,
  published: false,
  sourceUrl: 'https://example.org/etap',
}

const date = {
  examSessionId: sessionId,
  districtChamberId: null,
  startsAt: UtcIsoDateTime.make('2027-03-01T00:00:00.000Z'),
  endsAt: null,
  isConfirmed: false,
  sourceUrl: 'https://example.org/termin',
}

integration('the qualification process in admin', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('is open only to chamber editors', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(elsewhere)

        const refused = yield* Effect.flip(client.AdminProcess.GetChamberProcess({ params }))

        expect(refused).toEqual(new StaffPermissionRequired())
      }),
    )

    it.effect('keeps a stage with its date and checklist item', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)

        const { id: stageId } = yield* client.AdminProcess.CreateProcessStage({
          params,
          payload: stage,
        })

        const taken = yield* Effect.flip(
          client.AdminProcess.CreateProcessStage({ params, payload: stage }),
        )

        const { id: dateId } = yield* client.AdminProcess.SaveStageDate({
          params: { stageId },
          payload: date,
        })

        const again = yield* client.AdminProcess.SaveStageDate({
          params: { stageId },
          payload: { ...date, isConfirmed: true },
        })

        const item = {
          text: 'Pozycja testowa',
          stageId,
          sortOrder: 900,
          carriesOver: true,
          published: false,
          sourceUrl: 'https://example.org/lista',
        }

        const { id: itemId } = yield* client.AdminProcess.CreateChecklistItem({
          params,
          payload: item,
        })

        yield* client.AdminProcess.EditProcessStage({
          params: { stageId },
          payload: { ...stage, name: 'Etap po zmianie' },
        })
        yield* client.AdminProcess.EditChecklistItem({
          params: { itemId },
          payload: { ...item, text: 'Pozycja po zmianie' },
        })
        yield* client.AdminProcess.CheckProcessStage({ params: { stageId } })
        yield* client.AdminProcess.CheckStageDate({ params: { dateId } })
        yield* client.AdminProcess.CheckChecklistItem({ params: { itemId } })

        const stored = yield* client.AdminProcess.GetChamberProcess({ params })

        expect(taken).toEqual(new ProcessStageCodeExists())
        expect(again).toEqual({ id: dateId })
        expect(stored.stages).toContainEqual(
          expect.objectContaining({ id: stageId, name: 'Etap po zmianie' }),
        )
        expect(stored.dates).toContainEqual(
          expect.objectContaining({ ...date, id: dateId, stageId, isConfirmed: true }),
        )
        expect(stored.checklistItems).toContainEqual(
          expect.objectContaining({ id: itemId, text: 'Pozycja po zmianie', stageId }),
        )

        yield* client.AdminProcess.DeleteStageDate({ params: { dateId } })

        const gone = yield* Effect.flip(client.AdminProcess.DeleteStageDate({ params: { dateId } }))

        expect(gone).toEqual(new ChamberRecordNotFound())
      }),
    )
  })
})
