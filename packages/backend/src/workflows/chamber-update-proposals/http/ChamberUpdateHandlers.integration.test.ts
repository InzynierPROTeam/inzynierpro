import { expect } from '@effect/vitest'
import { ChamberUpdateOutdated } from '@inzpro/api-contracts/modules/chamber-updates/errors'
import { WorkConflict } from '@inzpro/api-contracts/modules/work-items/errors'
import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  chambersManagePermission,
  contentEditPermission,
  workItemsHandlePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { generalChamberOwner } from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { examDateChangeNotification } from '@inzpro/domain/modules/notifications/notification'
import { ProcessStageCode } from '@inzpro/domain/modules/qualification-process/process-stage'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Schema } from 'effect'
import { Digest } from 'effect/crypto'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { connectMcpClient, mcpSession } from '~backend/testing/McpClients.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

import { refusals } from '../mcp/ChamberDataTools.js'

const runtime = Layer.merge(onTestDatabase(staffModule), Digest.layerWebCrypto)

const editing: UserAccess = {
  role: staffRole,
  permissions: [chambersManagePermission, workItemsHandlePermission],
}

const elsewhere: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const engineers = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
const owner = { kind: generalChamberOwner, id: engineers }
const ownerParams = { ownerKind: 'general' as const, ownerId: engineers }

const source = 'https://example.org/kontakt'

const office = {
  name: 'Biuro z propozycji',
  address: 'ul. Nowa 2, Warszawa',
  isPrimary: false,
  openingHours: null,
  sortOrder: 7,
  published: true,
  sourceUrl: source,
  phones: [{ value: '22 000 00 00', label: null }],
  emails: [],
}

const session = {
  name: 'Sesja z propozycji',
  writtenAt: UtcIsoDateTime.make('2029-05-25T07:00:00.000Z'),
  isConfirmed: false,
  oralPlanningAt: UtcIsoDateTime.make('2029-06-08T07:00:00.000Z'),
  selectionClosesAt: UtcIsoDateTime.make('2029-06-29T07:00:00.000Z'),
  published: true,
  sourceUrl: 'https://example.org',
}

const movedTo = UtcIsoDateTime.make('2029-06-01T07:00:00.000Z')

const Proposed = Schema.Struct({ structuredContent: Schema.Struct({ workItemId: WorkItemId }) })

const connected = Effect.gen(function* () {
  const editor = yield* staffVisitor(editing)
  const { accessToken } = yield* connectMcpClient(editor)
  const mcp = yield* mcpSession(editor.baseUrl, accessToken)

  const propose = Effect.fnUntraced(function* (change: Schema.Json) {
    const answered = yield* mcp.callTool('propose_chamber_update', { change })
    const decoded = yield* Schema.decodeUnknownEffect(Proposed)(answered.result)

    return decoded.structuredContent.workItemId
  })

  const offices = editor.client.AdminContacts.GetChamberContacts({ params: ownerParams }).pipe(
    Effect.map(contacts => contacts.offices),
  )

  return { editor, mcp, propose, offices }
})

const newOffice = (name: string) => ({
  kind: 'office',
  owner,
  officeId: null,
  entry: { ...office, name },
})

integration('chamber update proposals of AI clients', shared => {
  shared.layer(runtime)(it => {
    it.effect('change nothing until an editor applies them with their source', () =>
      Effect.gen(function* () {
        const { editor, propose, offices } = yield* connected
        const params = { itemId: yield* propose(newOffice('Biuro do zastosowania')) }

        const found = offices.pipe(
          Effect.map(all => all.find(entry => entry.name === 'Biuro do zastosowania')),
        )

        const proposal = yield* editor.client.ChamberUpdates.GetChamberUpdateProposal({ params })
        const item = yield* editor.client.WorkItems.GetWorkItem({ params: { id: params.itemId } })

        expect(yield* found).toBeUndefined()
        expect(proposal).toMatchObject({ before: null, isOutdated: false })
        expect(item).toMatchObject({ kind: 'chamber_update_proposal', status: 'open' })

        yield* editor.client.ChamberUpdates.ApplyChamberUpdate({ params })

        const applied = yield* editor.client.WorkItems.GetWorkItem({
          params: { id: params.itemId },
        })

        expect(yield* found).toMatchObject({ sourceUrl: source, phones: office.phones })
        expect((yield* found)?.checkedAt).toBeDefined()
        expect(applied.status).toBe('done')
      }),
    )

    it.effect('can be rejected, after which they cannot be applied', () =>
      Effect.gen(function* () {
        const { editor, propose, offices } = yield* connected
        const params = { itemId: yield* propose(newOffice('Biuro do odrzucenia')) }

        yield* editor.client.ChamberUpdates.RejectChamberUpdate({ params })

        const refused = yield* Effect.flip(
          editor.client.ChamberUpdates.ApplyChamberUpdate({ params }),
        )

        const item = yield* editor.client.WorkItems.GetWorkItem({ params: { id: params.itemId } })

        expect(refused).toEqual(new WorkConflict())
        expect(item.status).toBe('dismissed')
        expect((yield* offices).map(entry => entry.name)).not.toContain('Biuro do odrzucenia')
      }),
    )

    it.effect('are refused when the record changed after they were proposed', () =>
      Effect.gen(function* () {
        const { editor, propose, offices } = yield* connected

        const { id } = yield* editor.client.AdminContacts.CreateChamberOffice({
          params: ownerParams,
          payload: { ...office, name: 'Biuro zmieniane' },
        })

        const params = {
          itemId: yield* propose({
            kind: 'office',
            owner,
            officeId: id,
            entry: { ...office, name: 'Biuro zmieniane', address: 'ul. Z propozycji 1' },
          }),
        }

        yield* editor.client.AdminContacts.EditChamberOffice({
          params: { officeId: id },
          payload: { ...office, name: 'Biuro zmieniane', address: 'ul. Ręczna 1' },
        })

        const proposal = yield* editor.client.ChamberUpdates.GetChamberUpdateProposal({ params })

        const refused = yield* Effect.flip(
          editor.client.ChamberUpdates.ApplyChamberUpdate({ params }),
        )

        const item = yield* editor.client.WorkItems.GetWorkItem({ params: { id: params.itemId } })

        expect(proposal?.before).toMatchObject({ entry: { address: office.address } })
        expect(proposal?.isOutdated).toBe(true)
        expect(refused).toEqual(new ChamberUpdateOutdated())
        expect(item.status).toBe('open')
        expect((yield* offices).find(entry => entry.id === id)?.address).toBe('ul. Ręczna 1')
      }),
    )

    it.effect('tell the learners about a new written date once applied', () =>
      Effect.gen(function* () {
        const { editor, propose } = yield* connected

        const { id } = yield* editor.client.AdminChambers.CreateExamSession({
          payload: { ...session, generalChamberId: engineers },
        })

        const learner = yield* Learners.onboardedLearner({
          ...Learners.configuration(),
          examSessionId: id,
        })

        const itemId = yield* propose({
          kind: 'exam_session',
          sessionId: id,
          entry: { ...session, writtenAt: movedTo, isConfirmed: true, sourceUrl: source },
        })

        yield* editor.client.ChamberUpdates.ApplyChamberUpdate({ params: { itemId } })

        const notices = yield* learner.client.Notifications.GetNotifications({ query: {} })

        expect(
          notices.data.filter(notice => notice.kind === examDateChangeNotification),
        ).toHaveLength(1)
      }),
    )

    it.effect('save a stage date read from read_chamber_data', () =>
      Effect.gen(function* () {
        const { editor, mcp, propose } = yield* connected

        const { id: sessionId } = yield* editor.client.AdminChambers.CreateExamSession({
          payload: { ...session, generalChamberId: engineers },
        })

        const { id: stageId } = yield* editor.client.AdminProcess.CreateProcessStage({
          params: { generalChamberId: engineers },
          payload: {
            code: ProcessStageCode.make('proposed-stage'),
            name: 'Etap z propozycji',
            phase: 'formalities',
            description: paragraphs('Opis etapu'),
            sortOrder: 90,
            published: true,
            sourceUrl: source,
          },
        })

        const read = yield* mcp.callTool('read_chamber_data', { chamber: owner })

        const itemId = yield* propose({
          kind: 'stage_date',
          stageId,
          entry: {
            examSessionId: sessionId,
            districtChamberId: null,
            startsAt: '2029-03-01T00:00:00.000Z',
            endsAt: null,
            isConfirmed: true,
            sourceUrl: source,
          },
        })

        yield* editor.client.ChamberUpdates.ApplyChamberUpdate({ params: { itemId } })

        const process = yield* editor.client.AdminProcess.GetChamberProcess({
          params: { generalChamberId: engineers },
        })

        expect(JSON.stringify(read.result)).toContain(stageId)
        expect(process.dates.find(date => date.stageId === stageId)).toMatchObject({
          examSessionId: sessionId,
          sourceUrl: source,
          isConfirmed: true,
        })
      }),
    )

    it.effect('are refused without the chambers permission', () =>
      Effect.gen(function* () {
        const outsider = yield* staffVisitor(elsewhere)
        const { accessToken } = yield* connectMcpClient(outsider)
        const mcp = yield* mcpSession(outsider.baseUrl, accessToken)

        const proposed = yield* mcp.callTool('propose_chamber_update', {
          change: newOffice('Bez uprawnień'),
        })

        const read = yield* mcp.callTool('read_chamber_data', {})

        expect(JSON.stringify(proposed.result)).toContain(refusals.permission)
        expect(JSON.stringify(read.result)).toContain(refusals.permission)
      }),
    )
  })
})
