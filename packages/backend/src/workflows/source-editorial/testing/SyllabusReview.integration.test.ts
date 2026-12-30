import { expect } from '@effect/vitest'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import {
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ByteSize } from '@inzpro/domain/modules/learning-content/content-asset'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { DateTime, Effect } from 'effect'
import * as SourcePdfFiles from '~backend/modules/sources/testing/SourcePdfFiles.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const on = (date: string) => dateTimeUtcToUtcIsoDateTime(DateTime.makeUnsafe(date))

integration('the syllabus review', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('take a saved list through its review to a confirmed path scope', () =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor({
          role: staffRole,
          permissions: [sourcesManagePermission, workItemsHandlePermission],
        })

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

        const bytes = yield* SourcePdfFiles.pdfOf(3)

        const upload = yield* client.AdminSourcePdfs.RequestSourcePdf({
          payload: { size: ByteSize.make(bytes.byteLength) },
        })

        yield* SourcePdfFiles.putFile(upload.uploadUrl, bytes)
        yield* client.AdminSourcePdfs.ConfirmSourcePdf({ params: { assetId: upload.assetId } })

        const { id: editionId } = yield* client.AdminSyllabi.CreateSyllabusEdition({
          payload: {
            seriesId: series.id,
            number: `review-${upload.assetId}`,
            publishedOn: on('2026-09-01'),
            stateDate: on('2026-08-31'),
            sessionIds: [session.id],
            pdfAssetId: upload.assetId,
          },
        })

        const document = yield* client.AdminSources.CreateDocument({
          payload: {
            kind: 'standard',
            code: ReferenceDocumentCode.make(`review-${upload.assetId}`),
            abbreviation: 'PN',
            title: 'Reviewed standard',
            description: null,
            eliIdentifier: null,
          },
        })

        const { id: documentEditionId } = yield* client.AdminSources.CreateEdition({
          params: { documentId: document.id },
          payload: {
            label: 'PN',
            textKind: 'original',
            effectiveFrom: on('2026-01-01'),
            externalUrl: 'https://www.pkn.pl/',
            pdfAssetId: null,
            availability: 'metadata_only',
            downloadable: false,
            baseText: null,
            amendingProvisions: [],
            stateDate: null,
          },
        })

        yield* client.AdminSources.PublishEdition({ params: { editionId: documentEditionId } })
        yield* SourceFixtures.makeCurrentEdition(document.id, documentEditionId)

        yield* client.AdminSyllabi.SaveSyllabusInterpretation({
          params: { editionId },
          payload: {
            items: [
              {
                title: 'Reviewed standard',
                target: { kind: 'document', documentId: document.id },
                paths: [{ pathId: path.id, depth: null }],
                partialScope: null,
                coveredUnits: [],
              },
            ],
          },
        })

        const work = yield* client.WorkItems.ListWorkItems({ query: { kind: 'syllabus_review' } })

        const reviews = yield* Effect.forEach(work.data, ({ id }) =>
          client.WorkReviews.GetSyllabusReview({ params: { id } }).pipe(
            Effect.map(review => ({ params: { id }, review })),
          ),
        )

        const { params, review } = reviews.find(item => item.review.editionId === editionId)!

        const paths: unknown = expect.arrayContaining([
          expect.objectContaining({
            pathId: path.id,
            addedDocuments: [expect.objectContaining({ id: document.id })],
          }),
        ])

        expect(review).toMatchObject({
          editionId,
          confirmedAt: null,
          blockers: [],
          paths,
        })

        yield* client.WorkReviews.ConfirmSyllabusReview({ params })

        const scoped = yield* client.AdminSyllabi.GetScopedPath({ params: { pathId: path.id } })

        expect(scoped.versions[0]?.documents).toContainEqual(
          expect.objectContaining({ documentId: document.id }),
        )
        expect((yield* client.WorkReviews.GetSyllabusReview({ params })).confirmedAt).not.toBeNull()
      }),
    )
  })
})
