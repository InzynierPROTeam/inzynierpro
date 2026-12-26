import { expect } from '@effect/vitest'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import { SyllabusNotFound, SyllabusRefused } from '@inzpro/api-contracts/modules/syllabi/errors'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  contentEditPermission,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ByteSize } from '@inzpro/domain/modules/learning-content/content-asset'
import { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as SourcePdfFiles from '../testing/SourcePdfFiles.js'

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const editing: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

const scopedPath = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const standardsListPdf = Effect.promise(async () => {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const page = pdf.addPage([595, 842])

  const write = (x: number, y: number, text: string) => page.drawText(text, { x, y, size: 8, font })

  ;['Kb', 'ID', 'IM', 'IKl', 'IKz', 'IH', 'IW', 'IT', 'IS', 'IE'].forEach((name, index) =>
    write(346 + index * 23, 757, name),
  )
  ;['1', '2', '3'].forEach((number, index) => write(47 + index * 80, 742, number))
  write(50, 702, '1')
  write(88, 702, '990001')
  write(126, 702, 'Probe norm.')
  write(126, 680, 'PN-B-00001:2004')
  write(346, 702, 'P')

  return new Uint8Array(await pdf.save())
})

const on = (date: string) => dateTimeUtcToUtcIsoDateTime(DateTime.makeUnsafe(date))

integration('the syllabus endpoints', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('takes a list from its file to a second interpretation version', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const options = yield* client.AdminSyllabi.GetSyllabusOptions()
        const chamber = options.chambers.find(candidate => candidate.shortName === 'IARP')

        const session = options.sessions.find(
          candidate => candidate.generalChamberId === chamber?.id,
        )

        const path = options.paths.find(candidate => candidate.generalChamberId === chamber?.id)

        if (chamber === undefined || session === undefined || path === undefined) {
          return yield* Effect.die('The seeded architects chamber is missing')
        }

        const series =
          options.series.find(
            candidate =>
              candidate.generalChamberId === chamber.id && candidate.kind === 'standards',
          ) ??
          (yield* client.AdminSyllabi.CreateSyllabusSeries({
            payload: { generalChamberId: chamber.id, kind: 'standards', name: 'Probe list' },
          }))

        const bytes = yield* SourcePdfFiles.pdfOf(2)

        const upload = yield* client.AdminSourcePdfs.RequestSourcePdf({
          payload: { size: ByteSize.make(bytes.byteLength) },
        })

        expect(yield* SourcePdfFiles.putFile(upload.uploadUrl, bytes)).toBe(200)

        yield* client.AdminSourcePdfs.ConfirmSourcePdf({ params: { assetId: upload.assetId } })

        const number = `probe-${upload.assetId}`

        const { id: editionId } = yield* client.AdminSyllabi.CreateSyllabusEdition({
          payload: {
            seriesId: series.id,
            number,
            publishedOn: on('2026-09-01'),
            stateDate: on('2026-08-31'),
            sessionIds: [session.id],
            pdfAssetId: upload.assetId,
          },
        })

        const document = yield* client.AdminSources.CreateDocument({
          payload: {
            kind: 'standard',
            code: ReferenceDocumentCode.make(`probe-${upload.assetId}`),
            abbreviation: 'PN',
            title: 'Probe standard',
            description: null,
            eliIdentifier: null,
          },
        })

        const items = [
          {
            title: 'Prawo budowlane',
            target: {
              kind: 'act',
              identifier: EliIdentifier.make('DU/1901/5'),
              amendments: { mode: 'by_date' },
            },
            paths: [{ pathId: path.id, depth: 'detailed' }],
            partialScope: null,
            coveredUnits: [],
          },
          {
            title: 'Probe standard',
            target: { kind: 'document', documentId: document.id },
            paths: [{ pathId: path.id, depth: null }],
            partialScope: 'Rozdział I',
            coveredUnits: [],
          },
        ] as const

        const params = { editionId }

        const first = yield* client.AdminSyllabi.SaveSyllabusInterpretation({
          params,
          payload: { items: [...items] },
        })

        const second = yield* client.AdminSyllabi.SaveSyllabusInterpretation({
          params,
          payload: { items: [...items] },
        })

        const details = yield* client.AdminSyllabi.GetSyllabusEdition({ params })

        const listed = yield* client.AdminSyllabi.ListSyllabusEditions({
          query: { seriesId: series.id },
        })

        expect([first.version, second.version]).toEqual([1, 2])
        expect(details.interpretation?.items).toMatchObject([
          { title: 'Prawo budowlane', build: { status: 'queued' }, document: null },
          { title: 'Probe standard', build: null, document: { id: document.id } },
        ])
        expect(listed.data.map(edition => edition.id)).toContain(editionId)
        expect((yield* Effect.promise(() => fetch(details.pdf.url))).status).toBe(200)

        const refused = yield* client.AdminSyllabi.SaveSyllabusInterpretation({
          params,
          payload: {
            items: [{ ...items[1], paths: [items[1].paths[0], items[1].paths[0]] }],
          },
        }).pipe(Effect.flip)

        expect(refused).toEqual(new SyllabusRefused({ reason: 'repeatedPath' }))
      }),
    )

    it.effect('proposes the items of an uploaded list of standards', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const options = yield* client.AdminSyllabi.GetSyllabusOptions()
        const chamber = options.chambers.find(candidate => candidate.shortName === 'PIIB')

        const session = options.sessions.find(
          candidate => candidate.generalChamberId === chamber?.id,
        )

        if (chamber === undefined || session === undefined) {
          return yield* Effect.die('The seeded engineers chamber is missing')
        }

        const series =
          options.series.find(
            candidate =>
              candidate.generalChamberId === chamber.id && candidate.kind === 'standards',
          ) ??
          (yield* client.AdminSyllabi.CreateSyllabusSeries({
            payload: { generalChamberId: chamber.id, kind: 'standards', name: 'Probe norms' },
          }))

        const bytes = yield* standardsListPdf

        const upload = yield* client.AdminSourcePdfs.RequestSourcePdf({
          payload: { size: ByteSize.make(bytes.byteLength) },
        })

        expect(yield* SourcePdfFiles.putFile(upload.uploadUrl, bytes)).toBe(200)

        yield* client.AdminSourcePdfs.ConfirmSourcePdf({ params: { assetId: upload.assetId } })

        const { id: editionId } = yield* client.AdminSyllabi.CreateSyllabusEdition({
          payload: {
            seriesId: series.id,
            number: `probe-${upload.assetId}`,
            publishedOn: on('2026-09-01'),
            stateDate: on('2026-08-31'),
            sessionIds: [session.id],
            pdfAssetId: upload.assetId,
          },
        })

        const reading = yield* client.AdminSyllabi.ReadSyllabusEdition({ params: { editionId } })

        expect(reading.stateDate).toBeNull()
        expect(reading.items).toMatchObject([
          {
            title: 'Probe norm.',
            target: { kind: 'document' },
            document: { abbreviation: 'PN-B-00001:2004' },
            problems: [],
          },
        ])
        expect(reading.items[0]?.paths.length).toBeGreaterThan(0)
      }),
    )

    it.effect('answers only holders of the source permission', () =>
      Effect.gen(function* () {
        const learner = yield* signedInVisitor
        const editor = yield* staffVisitor(editing)

        for (const { client } of [learner, editor]) {
          expect(yield* client.AdminSyllabi.GetSyllabusOptions().pipe(Effect.flip)).toEqual(
            new StaffPermissionRequired(),
          )
          expect(
            yield* client.AdminSyllabi.LookupCitation({
              query: { citation: 'Dz.U.25.418' },
            }).pipe(Effect.flip),
          ).toEqual(new StaffPermissionRequired())
          expect(
            yield* client.AdminSyllabi.GetScopedPath({ params: { pathId: scopedPath } }).pipe(
              Effect.flip,
            ),
          ).toEqual(new StaffPermissionRequired())
          expect(
            yield* client.AdminSyllabi.ReorderPathDocuments({
              params: { pathId: scopedPath },
              payload: { documentIds: [ReferenceDocumentId.make(scopedPath)] },
            }).pipe(Effect.flip),
          ).toEqual(new StaffPermissionRequired())
        }
      }),
    )

    it.effect('shows the lists of a path and takes an order naming all of its documents', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const params = { pathId: scopedPath }
        const { documents, versions } = yield* client.AdminSyllabi.GetScopedPath({ params })

        expect(versions.map(version => version.label)).toEqual([
          'Wykaz jesień 2027',
          'Wykaz wiosna 2027',
        ])

        const [first, ...rest] = documents.map(document => document.id)

        yield* client.AdminSyllabi.ReorderPathDocuments({
          params,
          payload: { documentIds: [first!, ...rest] },
        })
        expect(
          yield* client.AdminSyllabi.ReorderPathDocuments({
            params,
            payload: { documentIds: [first!] },
          }).pipe(Effect.flip),
        ).toEqual(new SyllabusRefused({ reason: 'incompleteOrder' }))
      }),
    )

    it.effect('knows nothing of a missing edition or an unreadable citation', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(managing)
        const params = { editionId: SyllabusEditionId.make('0198a000-0000-7000-8000-000000000999') }

        expect(yield* client.AdminSyllabi.GetSyllabusEdition({ params }).pipe(Effect.flip)).toEqual(
          new SyllabusNotFound(),
        )
        expect(
          yield* client.AdminSyllabi.LookupCitation({ query: { citation: 'Prawo' } }).pipe(
            Effect.flip,
          ),
        ).toEqual(new SyllabusNotFound())
      }),
    )
  })
})
