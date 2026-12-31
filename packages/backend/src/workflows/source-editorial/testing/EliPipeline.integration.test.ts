import { readFile } from 'node:fs/promises'

import { expect } from '@effect/vitest'
import { StartEliBuildPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { Uuid } from '@inzpro/domain/common/id'
import { PageLimit } from '@inzpro/domain/common/pagination'
import {
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import {
  ReferenceDocumentCode,
  type ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { workKindEditionReview, workStatusDone } from '@inzpro/domain/modules/work-items/work-item'
import { paragraphs, plainText, RichContent } from '@inzpro/rich-content/rich-content'
import { Array as Arr, DateTime, Effect, Layer, Option, Schedule, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { HttpClient, HttpClientResponse } from 'effect/http'
import { processEliBuilds, workerApplication } from '~backend/layers.js'
import { EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import * as Sources from '~backend/modules/sources/layers.js'
import { eliBuildQueueName } from '~backend/modules/sources/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import { FileUploads } from '~backend/runtime/storage/FileUploads.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { recordedEli } from '~backend/testing/RecordedEli.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'
import { TestBucket } from '~backend/testing/TestBucket.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as BuildEliEditionCommand from '../application/BuildEliEditionCommand.js'

const addedArticle: unknown = expect.arrayContaining(['art:5a'])

const buildTimeout = { timeout: 90_000 }

const fixturesOf = (name: string) =>
  new URL(`../../../testing/fixtures/eli/${name}`, import.meta.url)

const piibExcerpts = new Map([
  ['/eli/acts/DU/2025/418', 'piib-2026-1-418-excerpt.html'],
  ['/eli/acts/DU/2025/1080', 'piib-2026-1-1080-excerpt.html'],
  ['/eli/acts/DU/2025/1535', 'piib-2026-1-1535-excerpt.html'],
])

const withPiibExcerpts = HttpClient.make(request => {
  const { pathname } = new URL(request.url)
  const excerpt = piibExcerpts.get(pathname.replace(/\/text\.html$/u, ''))

  if (excerpt === undefined) {
    return recordedEli.execute(request)
  }

  if (pathname.endsWith('/text.html')) {
    return Effect.promise(async () => {
      const file = await readFile(fixturesOf(excerpt), 'utf8')

      return HttpClientResponse.fromWeb(request, new Response(file))
    })
  }

  return recordedEli.execute(request).pipe(
    Effect.flatMap(response => response.json),
    Effect.map(metadata =>
      HttpClientResponse.fromWeb(request, Response.json({ ...Object(metadata), textHTML: true })),
    ),
  )
})

const testStorage = Layer.unwrap(
  Effect.map(TestBucket, bucket => S3FileStorage.configured(bucket.config)),
)

const failingFirstUpload = Layer.effect(
  FileStorage,
  Effect.gen(function* () {
    const fileStorage = yield* FileStorage
    let hasFailed = false

    return FileStorage.of({
      ...fileStorage,
      put: file =>
        Effect.suspend(() => {
          if (hasFailed) {
            return fileStorage.put(file)
          }

          hasFailed = true

          return Effect.fail(
            new InfrastructureError({ service: 'FileStorage', cause: 'Temporary failure' }),
          )
        }),
    })
  }),
).pipe(Layer.provide(testStorage))

const pipeline = (
  purpose: string,
  {
    eli = recordedEli,
    storage = testStorage,
  }: {
    readonly eli?: HttpClient.HttpClient
    readonly storage?: typeof testStorage
  } = {},
) =>
  onOwnServer(
    purpose,
    Layer.mergeAll(Sources.eliBuild, JobBacklogReader.layer).pipe(
      Layer.provide([
        Sources.eliBaseText.pipe(
          Layer.provideMerge([
            Sources.eliClient.pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient, eli))),
            Sources.eliDocumentClient,
          ]),
        ),
        FileUploads.layer.pipe(Layer.provideMerge(storage), Layer.provide(SqlStoredFiles.layer)),
      ]),
      Layer.provideMerge(workerApplication),
      Layer.provideMerge(jobQueueStoreLayer({ pollInterval: '50 millis' })),
    ),
  )

const manager = staffVisitor({
  role: staffRole,
  permissions: [sourcesManagePermission, workItemsHandlePermission],
})

const reviewerOnly = staffVisitor({ role: staffRole, permissions: [workItemsHandlePermission] })

type Visitor = Effect.Success<typeof manager>

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

const start = ({ client }: Visitor, input: typeof StartEliBuildPayload.Encoded) =>
  Schema.decodeEffect(StartEliBuildPayload)(input).pipe(
    Effect.flatMap(payload => client.AdminSources.StartEliBuild({ payload })),
    Effect.map(({ id }) => id),
  )

const readBuild = ({ client }: Visitor, buildId: EliBuildId) =>
  client.AdminSources.GetEliBuild({ params: { buildId } })

const consumedUntilSettled = Effect.fnUntraced(function* (buildId: EliBuildId) {
  const jobBacklogReader = yield* JobBacklogReader

  const settlement = jobBacklogReader
    .isPending({ queue: eliBuildQueueName, id: buildId })
    .pipe(
      Effect.repeat({ until: isPending => !isPending, schedule: Schedule.spaced('100 millis') }),
    )

  yield* Effect.raceFirst(processEliBuilds, settlement)
})

const settled = (visitor: Visitor, buildId: EliBuildId) =>
  Effect.andThen(consumedUntilSettled(buildId), readBuild(visitor, buildId))

const built = Effect.fnUntraced(function* (visitor: Visitor, buildId: EliBuildId) {
  const build = yield* settled(visitor, buildId)

  if (build.status !== 'succeeded') {
    return yield* Effect.die(new Error(`The ELI build ${build.status}`))
  }

  return build
})

const startBuilt = (visitor: Visitor, input: typeof StartEliBuildPayload.Encoded) =>
  Effect.flatMap(start(visitor, input), buildId => built(visitor, buildId))

const reviewsOf = ({ client }: Visitor, buildId: EliBuildId) =>
  Effect.map(
    client.WorkItems.ListWorkItems({
      query: { kind: workKindEditionReview, sourceId: Uuid.make(buildId) },
    }),
    page => page.data,
  )

const reviewOf = Effect.fnUntraced(function* (visitor: Visitor, buildId: EliBuildId) {
  const [review] = yield* reviewsOf(visitor, buildId)

  return { params: { id: review!.id } }
})

const publishReview = Effect.fnUntraced(function* (visitor: Visitor, buildId: EliBuildId) {
  return yield* visitor.client.WorkReviews.PublishReviewedEdition(yield* reviewOf(visitor, buildId))
})

const editionOf = ({ client }: Visitor, editionId: DocumentEditionId) =>
  client.AdminSources.GetEdition({ params: { editionId } })

const treeOf = ({ client }: Visitor, editionId: DocumentEditionId) =>
  client.AdminSources.GetEditionSections({ params: { editionId } })

const editionCount = ({ client }: Visitor, documentId: ReferenceDocumentId) =>
  Effect.map(
    client.AdminSources.ListEditions({ params: { documentId }, query: {} }),
    page => page.meta.total,
  )

const listedAmendments = (
  identifier: string,
  stateDate: string,
  provisions: Arr.NonEmptyReadonlyArray<readonly [string, string]>,
): typeof StartEliBuildPayload.Encoded => ({
  identifier,
  amendments: {
    mode: 'listed',
    stateDate,
    provisions: Arr.map(provisions, ([amending, article]) => ({ identifier: amending, article })),
  },
})

const previousEdition = Effect.fnUntraced(function* (
  documentId: ReferenceDocumentId,
  {
    effectiveFrom = '2024-01-01',
    published = false,
    addresses = ['art:1', 'art:9999'],
  }: { effectiveFrom?: string; published?: boolean; addresses?: readonly string[] } = {},
) {
  const secureRandom = yield* SecureRandom.SecureRandom
  const id = DocumentEditionId.make(yield* secureRandom.uuidV7())

  yield* SourceFixtures.createEdition({
    id,
    documentId,
    label: 'Previous base text',
    textKind: 'original',
    effectiveFrom: DateTime.makeUnsafe(`${effectiveFrom}T00:00:00.000Z`),
    externalUrl: 'https://example.org/previous',
    pdfAssetId: Option.none(),
    availability: 'full_content',
    downloadable: false,
    published: false,
  })

  for (const [position, address] of addresses.entries()) {
    yield* SourceFixtures.saveSectionContent({
      editionId: id,
      address: DocumentSectionAddress.make(address),
      parentAddress: Option.none(),
      position: SectionPosition.make(position + 1),
      title: Option.none(),
      marker: Option.none(),
      status: inForceSection,
      content: Option.some(paragraphs('Previous wording.')),
    })
  }

  if (published) {
    yield* SourceFixtures.publishEdition(id)
  }

  return id
})

integration('ELI edition pipeline', shared => {
  shared.layer(pipeline('eli_upload', { storage: failingFirstUpload }))(it => {
    it.effect(
      'retries a failed upload without leaving an edition and reuses the successful import',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const reviewer = yield* reviewerOnly
          const stranger = yield* staffVisitor({ role: staffRole, permissions: [] })
          const identifier = 'DU/2024/725'

          const catalogue = yield* editor.client.AdminSources.ListDocuments({
            query: { limit: PageLimit.make(100) },
          })

          const { id: documentId } = catalogue.data.find(
            document => document.code === 'prawo-budowlane',
          )!

          const previousEditionId = yield* previousEdition(documentId)
          const before = yield* editionCount(editor, documentId)

          expect(yield* tagOf(start(stranger, { identifier }))).toBe('StaffPermissionRequired')

          const buildId = yield* start(editor, {
            identifier: 'https://eli.gov.pl/eli/DU/2024/725/tj',
          })

          expect(yield* tagOf(readBuild(stranger, buildId))).toBe('StaffPermissionRequired')

          const run = yield* built(editor, buildId)
          const duplicate = yield* startBuilt(editor, { identifier })

          expect(run.report.unitCount).toBeGreaterThan(2_000)
          expect(duplicate).toMatchObject({ id: run.id, editionId: run.editionId })
          expect(yield* editionCount(editor, documentId)).toBe(before + 1)
          expect(run.report.comparison).toMatchObject({
            previousEditionId,
            added: addedArticle,
            changed: ['art:1'],
            removed: ['art:9999'],
          })

          expect(yield* reviewsOf(reviewer, buildId)).toMatchObject([
            { status: 'open', submissionCount: 0 },
          ])

          const review = yield* reviewOf(reviewer, buildId)

          expect(yield* reviewer.client.WorkReviews.GetEditionReview(review)).toMatchObject({
            editionId: run.editionId,
            buildId,
            unitCount: run.report.unitCount,
            amendingActs: [],
            changedCount: 1,
            addedCount: run.report.unitCount - 1,
            removedCount: 1,
          })

          const changes = yield* reviewer.client.WorkReviews.ListEditionReviewChanges({
            ...review,
            query: { limit: PageLimit.make(1) },
          })

          expect(changes.data).toMatchObject([
            {
              before: {
                address: 'art:1',
                content: { content: paragraphs('Previous wording.') },
              },
              after: { address: 'art:1' },
              buildIdentifier: identifier,
              instructions: [],
              manualInstructions: [],
            },
          ])
          expect(changes.data[0]!.after.content).not.toEqual(changes.data[0]!.before.content)

          expect(yield* tagOf(publishReview(reviewer, buildId))).toBe('StaffPermissionRequired')
          expect(
            yield* tagOf(
              editor.client.AdminSources.PublishEdition({
                params: { editionId: run.editionId },
              }),
            ),
          ).toBe('SourceConflict')
          expect(
            yield* tagOf(
              reviewer.client.WorkSubmissions.ChangeWorkStatus({
                ...review,
                payload: { status: workStatusDone, reply: null, overrides: [] },
              }),
            ),
          ).toBe('WorkConflict')

          const edition = yield* editionOf(editor, run.editionId)

          expect(edition).toMatchObject({
            documentId,
            publishedAt: null,
            baseText: identifier,
            textKind: 'official_consolidated',
            availability: 'full_content',
          })
          expect(edition.pdf!.pageCount).toBe(93)
          expect((yield* Effect.promise(() => fetch(edition.pdf!.url))).ok).toBe(true)
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_discard'))(it => {
    it.effect(
      'discards a built draft with its build and dismisses its review',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const reviewer = yield* reviewerOnly
          const identifier = 'DU/2024/725'

          const catalogue = yield* editor.client.AdminSources.ListDocuments({
            query: { limit: PageLimit.make(100) },
          })

          const { id: documentId } = catalogue.data.find(
            document => document.code === 'prawo-budowlane',
          )!

          const previousEditionId = yield* previousEdition(documentId)
          const before = yield* editionCount(editor, documentId)
          const run = yield* startBuilt(editor, { identifier })

          const discard = (visitor: Visitor, editionId: DocumentEditionId) =>
            visitor.client.SourceEditorial.DiscardEdition({ params: { editionId } })

          expect(yield* tagOf(discard(reviewer, run.editionId))).toBe('StaffPermissionRequired')

          yield* discard(editor, previousEditionId)

          expect(yield* readBuild(editor, run.id)).toMatchObject({
            report: { comparison: null },
          })

          yield* discard(editor, run.editionId)

          expect(yield* editionCount(editor, documentId)).toBe(before - 1)
          expect(yield* tagOf(editionOf(editor, run.editionId))).toBe('ReferenceDocumentNotFound')
          expect(yield* tagOf(readBuild(editor, run.id))).toBe('EliBuildNotFound')
          expect(yield* reviewsOf(editor, run.id)).toMatchObject([{ status: 'dismissed' }])

          const rebuilt = yield* startBuilt(editor, { identifier })

          expect(rebuilt.editionId).not.toBe(run.editionId)
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_baseline'))(it => {
    it.effect(
      'reviews a draft against the published edition once the compared draft is discarded',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const reviewer = yield* reviewerOnly

          const catalogue = yield* editor.client.AdminSources.ListDocuments({
            query: { limit: PageLimit.make(100) },
          })

          const { id: documentId } = catalogue.data.find(
            document => document.code === 'prawo-budowlane',
          )!

          yield* previousEdition(documentId, {
            effectiveFrom: '2023-01-01',
            published: true,
            addresses: ['art:1', 'art:9998', 'art:9999'],
          })
          const draftId = yield* previousEdition(documentId)
          const run = yield* startBuilt(editor, { identifier: 'DU/2024/725' })
          const review = yield* reviewOf(reviewer, run.id)

          expect(yield* reviewer.client.WorkReviews.GetEditionReview(review)).toMatchObject({
            removedCount: 1,
          })

          yield* editor.client.SourceEditorial.DiscardEdition({ params: { editionId: draftId } })

          expect(yield* reviewer.client.WorkReviews.GetEditionReview(review)).toMatchObject({
            changedCount: 1,
            addedCount: run.report.unitCount - 1,
            removedCount: 2,
          })
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_review'))(it => {
    it.effect(
      'keeps no edition of a build whose review cannot be registered',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const buildId = yield* start(editor, { identifier: 'DU/2024/725' })
          const failure = new InfrastructureError({ service: 'EditionReviewWork', cause: 'test' })

          const failed = yield* BuildEliEditionCommand.execute(buildId).pipe(
            Effect.provideService(
              EditionReviewWork,
              EditionReviewWork.of({
                register: () => Effect.fail(failure),
                finish: () => Effect.void,
                dismiss: () => Effect.void,
              }),
            ),
            Effect.flip,
          )

          expect(failed).toBe(failure)
          const unreviewed = yield* readBuild(editor, buildId)

          expect(unreviewed.status).toBe('queued')
          expect(unreviewed).not.toHaveProperty('editionId')
          expect(yield* BuildEliEditionCommand.execute(buildId)).toBe(true)
          expect(yield* reviewsOf(editor, buildId)).toHaveLength(1)
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_drafts'))(it => {
    it.effect(
      'starts a PDF-only draft from a consolidated act without HTML',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const run = yield* startBuilt(editor, { identifier: 'DU/2025/418' })

          expect(run.report).toMatchObject({ unitCount: 0, comparison: null, warnings: [] })
          expect(yield* editionOf(editor, run.editionId)).toMatchObject({
            publishedAt: null,
            availability: 'pdf_only',
            baseText: 'DU/2025/418',
          })
        }),
      buildTimeout,
    )

    it.effect(
      'starts a new build of an act whose delivery failed for good',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const identifier = 'DU/1900/1'
          const first = yield* start(editor, { identifier })

          expect(yield* settled(editor, first)).toMatchObject({ status: 'failed' })
          expect(yield* start(editor, { identifier })).not.toBe(first)
        }),
      buildTimeout,
    )

    it.effect(
      'keeps a consolidation with missing official HTML unpublished and reports why',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager

          const run = yield* startBuilt(
            editor,
            listedAmendments('DU/2025/418', '2026-01-01', [['DU/2025/1080', '41']]),
          )

          expect(run.report.warnings).toEqual(
            expect.arrayContaining([expect.objectContaining({ kind: 'amendment_unresolved' })]),
          )
          expect(yield* editionOf(editor, run.editionId)).toMatchObject({
            label: 'tekst ujednolicony wg wykazu, stan na 2026-01-01',
            textKind: 'editorial_consolidation',
            publishedAt: null,
            amendingProvisions: ['DU/2025/1080 art.41'],
          })
          expect(yield* tagOf(publishReview(editor, run.id))).toBe('SourceConflict')
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_excerpts', { eli: withPiibExcerpts }))(it => {
    it.effect(
      'rebuilds an edition from its dated syllabus and official excerpts',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager

          const run = yield* startBuilt(
            editor,
            listedAmendments('DU/2025/418', '2026-01-01', [
              ['DU/2025/1080', '41'],
              ['DU/2025/1535', '3'],
              ['DU/2025/1847', '1'],
            ]),
          )

          expect(
            run.report.warnings.filter(warning => warning.kind === 'amendment_unresolved'),
          ).toEqual([])
          expect([...new Set(run.report.changes?.map(change => change.identifier))]).toEqual([
            'DU/2025/1080',
            'DU/2025/1535',
          ])
          expect(run.report.changes?.map(change => change.address)).toEqual(
            expect.arrayContaining([
              'art:29/ust:2/pkt:24',
              'art:29/ust:2/pkt:29',
              'art:29/ust:4/pkt:4',
              'art:62a/ust:5a',
              'art:62a/ust:5a/pkt:2',
              'art:3/pkt:3',
            ]),
          )

          const { sections } = yield* treeOf(editor, run.editionId)
          const definition = sections.find(section => section.address === 'art:3/pkt:3')

          expect(plainText(definition!.content!.content)).toContain('biogazowni rolniczej')
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_instructions'))(it => {
    it.effect(
      'applies recognized instructions in order and holds the review until the rest is fixed',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const provision = ['DU/2025/9999', '41'] as const
          const input = listedAmendments('DU/2024/725', '2025-12-01', [provision])
          const run = yield* startBuilt(editor, input)
          const { editionId } = run

          for (const [point, address] of [
            ['pint_1', 'art:2'],
            ['pint_2', 'art:2a'],
            ['pint_3', 'art:3'],
            ['pint_4', 'art:2'],
          ]) {
            expect(run.report.changes).toContainEqual(
              expect.objectContaining({
                identifier: 'DU/2025/9999',
                article: '41',
                point,
                address,
              }),
            )
          }

          expect(run.report.warnings).toContainEqual({
            kind: 'amendment_unresolved',
            address: 'art:4',
            instruction: 'DU/2025/9999 art.41 pint_5: w art. 4 skreśla się zdanie drugie.',
          })
          expect((yield* editionOf(editor, editionId)).amendingProvisions).toEqual([
            'DU/2025/9999 art.41',
          ])

          const repeated = yield* startBuilt(
            editor,
            listedAmendments('DU/2024/725', '2025-12-01', [provision, provision]),
          )

          expect(repeated.editionId).toBe(editionId)

          yield* SourceFixtures.saveSectionContent({
            editionId,
            address: DocumentSectionAddress.make('art:2'),
            parentAddress: Option.some(DocumentSectionAddress.make('rozdz:1')),
            position: SectionPosition.make(2),
            title: Option.none(),
            marker: Option.none(),
            status: inForceSection,
            content: Option.some(paragraphs('A differing draft.')),
          })

          expect((yield* startBuilt(editor, input)).editionId).not.toBe(editionId)
          expect(yield* tagOf(publishReview(editor, run.id))).toBe('SourceConflict')

          const tree = yield* treeOf(editor, editionId)
          const unit = tree.sections.find(row => row.address === 'art:4')!
          const warning = tree.warnings.find(item => item.kind === 'amendment_unresolved')!
          const params = { editionId }

          expect(
            yield* tagOf(
              editor.client.AdminSources.RemoveUnit({
                params,
                payload: { address: unit.address },
              }),
            ),
          ).toBe('SourceConflict')

          const save = (content: RichContent | null) =>
            editor.client.AdminSources.SaveUnit({
              params,
              payload: {
                parentAddress: unit.parentAddress,
                originalAddress: unit.address,
                address: unit.address,
                position: SectionPosition.make(1),
                title: unit.title,
                marker: unit.marker,
                status: unit.status,
                content,
                warning: { buildId: warning.buildId, index: warning.index },
              },
            })

          const unedited = yield* Schema.decodeUnknownEffect(RichContent)(unit.content!.content)

          expect(yield* tagOf(save(unedited))).toBe('SourceConflict')

          yield* save(paragraphs('Poprawiona treść'))

          const repaired = yield* treeOf(editor, editionId)
          const kinds = repaired.warnings.map(item => item.kind)

          expect(kinds).not.toContain('amendment_unresolved')
          expect(kinds).not.toEqual([])
          expect(yield* tagOf(publishReview(editor, run.id))).toBe('SourceConflict')
        }),
      buildTimeout,
    )
  })

  shared.layer(pipeline('eli_by_date'))(it => {
    it.effect(
      'publishes a reviewed edition built from the amendments in force on a date',
      () =>
        Effect.gen(function* () {
          const editor = yield* manager
          const reviewer = yield* reviewerOnly

          const input: typeof StartEliBuildPayload.Encoded = {
            identifier: 'DU/2025/9996',
            amendments: { mode: 'by_date', stateDate: '2025-10-01' },
          }

          const run = yield* startBuilt(editor, input)
          const { editionId } = run

          expect(run.report.changes?.map(change => change.identifier)).toEqual([
            'DU/2025/9997',
            'DU/2025/9995',
          ])
          expect(run.report.warnings.map(warning => warning.kind)).toEqual([
            'article_count_mismatch',
          ])

          const review = yield* reviewOf(reviewer, run.id)

          expect(yield* reviewer.client.WorkReviews.GetEditionReview(review)).toMatchObject({
            amendingActs: ['DU/2025/9995', 'DU/2025/9997'],
            warnings: [{ kind: 'article_count_mismatch' }],
          })

          const changes = yield* reviewer.client.WorkReviews.ListEditionReviewChanges({
            ...review,
            query: { limit: PageLimit.make(1) },
          })

          expect(changes.meta).toMatchObject({ limit: 1 })
          expect(changes.data).toMatchObject([
            {
              before: { address: 'art:1' },
              after: { address: 'art:1' },
              instructions: [{ identifier: 'DU/2025/9997' }, { identifier: 'DU/2025/9995' }],
            },
          ])
          expect(yield* tagOf(publishReview(editor, run.id))).toBe('SourceConflict')

          const tree = yield* treeOf(editor, editionId)
          const [warning] = tree.warnings
          const unit = tree.sections.find(row => row.address === 'art:1')!

          const content = yield* Schema.decodeUnknownEffect(RichContent)(unit.content!.content)

          yield* editor.client.AdminSources.SaveUnit({
            params: { editionId },
            payload: {
              parentAddress: unit.parentAddress,
              originalAddress: unit.address,
              address: unit.address,
              position: SectionPosition.make(1),
              title: unit.title,
              marker: unit.marker,
              status: unit.status,
              content,
              warning: { buildId: warning!.buildId, index: warning!.index },
            },
          })
          yield* publishReview(editor, run.id)

          expect(yield* reviewsOf(reviewer, run.id)).toMatchObject([{ status: 'done' }])

          yield* editor.client.SourceEditorial.SetCurrentEdition({ params: { editionId } })

          const repeated = yield* startBuilt(editor, input)

          expect(repeated.id).not.toBe(run.id)
          expect(repeated.editionId).toBe(editionId)
          expect(yield* reviewsOf(reviewer, repeated.id)).toMatchObject([{ status: 'done' }])

          const learner = yield* signedInVisitor
          const qualificationPathId = yield* pathOf(examConfiguration)
          const code = ReferenceDocumentCode.make('eli-du-2025-9996')

          yield* learner.client.Preparation.CompleteOnboarding({ payload: examConfiguration })
          yield* SourceFixtures.attachPathDocument(
            qualificationPathId,
            (yield* editionOf(editor, editionId)).documentId,
          )

          const params = { qualificationPathId, code }

          const candidates = yield* learner.client.Sources.GetDocumentPackageCandidates({
            params: { qualificationPathId },
          })

          const { sections } = yield* learner.client.Sources.GetDocumentSections({
            params,
            query: {},
          })

          expect(candidates.documents).toEqual(
            expect.arrayContaining([expect.objectContaining({ code, availability: 'included' })]),
          )
          expect(plainText(sections[0]!.content!.content)).toBe('Ustawa określa warunki ochrony.')
          expect(yield* tagOf(learner.client.Sources.GetDocumentPdf({ params, query: {} }))).toBe(
            'ReferenceDocumentNotFound',
          )

          const { files, url } = yield* learner.client.Sources.GetDocumentPdfDownload({
            params,
            query: {},
          })

          expect(files?.map(file => file.title)).toEqual([
            'Prawo testowe – Dz.U. 2025 poz. 9996',
            'Zmiana: Dz.U. 2025 poz. 9997',
            'Zmiana: Dz.U. 2025 poz. 9995',
          ])
          expect(url).toBe(files?.[0]?.url)

          const expected = ['2025-1080.pdf', '2020-1.pdf', '2024-725.pdf']

          for (const [index, file] of (files ?? []).entries()) {
            const download = yield* Effect.promise(() => fetch(file.url))
            const body = yield* Effect.promise(() => download.arrayBuffer())
            const stored = yield* Effect.promise(() => readFile(fixturesOf(expected[index]!)))

            expect(download.headers.get('content-disposition')).toMatch(/attachment; filename=/u)
            expect(Buffer.from(body).equals(stored)).toBe(true)
          }
        }),
      buildTimeout,
    )
  })
})
