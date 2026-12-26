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
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { SyllabusEditionId } from '@inzpro/domain/modules/learning-content/syllabus'
import { DateTime, Effect } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as SourcePdfFiles from '../testing/SourcePdfFiles.js'

const managing: UserAccess = { role: staffRole, permissions: [sourcesManagePermission] }

const editing: UserAccess = { role: staffRole, permissions: [contentEditPermission] }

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
        }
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
