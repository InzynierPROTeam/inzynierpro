import { readFile } from 'node:fs/promises'

import type {
  RemoveUnitPayload,
  SaveUnitPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import type { StartEliBuildPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { EditionTree } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  StartedEliBuild,
  EliBuild,
  DocumentPdfDownloadResponse,
  DocumentSectionsResponse,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import { databaseLayerFromConfig } from '@inzpro/db'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { SectionPosition } from '@inzpro/domain/modules/learning-content/document-section-address'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { paragraphs, plainText } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Exit, Layer, Option, Schema, Scope } from 'effect'
import { HttpClient, HttpClientResponse } from 'effect/http'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { workerApplication } from '~api/layers.js'
import { jobQueueStoreLayer } from '~api/lib/job-queue.js'
import { startTestApi, type TestApi, type TestVisitor } from '~api/test/api-server.js'
import { signedInAccount } from '~api/test/content-assets.js'
import { recordedEli } from '~api/test/eli-fixtures.js'
import { createStudyFixture } from '~api/test/preparation-fixtures.js'
import { learningRequest, loginForPreparation } from '~api/test/preparation.js'
import { runFixture } from '~api/test/run-fixture.js'

import { attachPathDocument } from '../application/attach-path-document.command.js'
import { processEliBuilds } from '../application/eli-build.job.js'
import { FileStorageError } from '../application/errors.js'
import { FileStorage } from '../application/file-storage.service.js'
import { LearningContentRepository } from '../application/learning-content.repository.js'
import { SourceRepository } from '../application/source.repository.js'
import * as LearningContent from '../layers.js'

let api: TestApi
const scope = Scope.makeUnsafe()
let failNextStorageWrite = false
let storageFailures = 0

let withPiibExcerpts = false

const piibExcerpts = new Map([
  ['/eli/acts/DU/2025/418', 'piib-2026-1-418-excerpt.html'],
  ['/eli/acts/DU/2025/1080', 'piib-2026-1-1080-excerpt.html'],
  ['/eli/acts/DU/2025/1535', 'piib-2026-1-1535-excerpt.html'],
])

const fixtureClient = HttpClient.make(request => {
  const { pathname } = new URL(request.url)

  if (!withPiibExcerpts) {
    return recordedEli.execute(request)
  }

  const excerpt = piibExcerpts.get(pathname.replace(/\/text\.html$/u, ''))

  if (excerpt === undefined) {
    return recordedEli.execute(request)
  }

  if (pathname.endsWith('/text.html')) {
    return Effect.promise(async () => {
      const file = await readFile(
        new URL(`../../../test/fixtures/eli/${excerpt}`, import.meta.url),
        'utf8',
      )

      return HttpClientResponse.fromWeb(request, new Response(file))
    })
  }

  return recordedEli.execute(request).pipe(
    Effect.flatMap(response => response.text),
    Effect.map(body => {
      const metadata = JSON.parse(body)

      return HttpClientResponse.fromWeb(request, Response.json({ ...metadata, textHTML: true }))
    }),
  )
})

beforeAll(async () => {
  api = await startTestApi()

  const storage = Layer.effect(
    FileStorage,
    Effect.gen(function* () {
      const original = yield* FileStorage

      return FileStorage.of({
        ...original,
        put: file =>
          Effect.suspend(() => {
            if (failNextStorageWrite) {
              storageFailures++
              failNextStorageWrite = false

              return Effect.fail(
                new FileStorageError({ cause: new Error('Temporary storage failure') }),
              )
            }

            return original.put(file)
          }),
      })
    }),
  ).pipe(Layer.provide(LearningContent.storage))

  const worker = Layer.effectDiscard(Effect.forkScoped(processEliBuilds)).pipe(
    Layer.provide([
      workerApplication.pipe(
        Layer.provide(jobQueueStoreLayer()),
        Layer.provide(databaseLayerFromConfig),
      ),
      LearningContent.eliBaseText.pipe(
        Layer.provideMerge([
          LearningContent.eli.pipe(
            Layer.provide(Layer.succeed(HttpClient.HttpClient, fixtureClient)),
          ),
          LearningContent.eliDocumentParser,
        ]),
      ),
      storage,
    ]),
  )

  await Effect.runPromise(Layer.buildWithScope(worker, scope))
})

afterAll(async () => {
  await Effect.runPromise(Scope.close(scope, Exit.void))
  await api.close()
})

const manager = () =>
  signedInAccount(api, { role: staffRole, permissions: [sourcesManagePermission] })

const request = (
  visitor: TestVisitor,
  path: string,
  method = 'GET',
  payload?:
    | typeof RemoveUnitPayload.Encoded
    | typeof StartEliBuildPayload.Encoded
    | typeof SaveUnitPayload.Encoded,
) =>
  visitor.jar.fetch(new URL('/api/v1/admin/sources/' + path, api.baseUrl), {
    method,
    headers: { 'content-type': 'application/json' },
    body: payload === undefined ? null : JSON.stringify(payload),
  })

const start = async (editor: TestVisitor, identifier: string) => {
  const response = await request(editor, 'eli-builds', 'POST', { identifier })
  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(StartedEliBuild)(await response.json()).id
}

const readBuild = async (editor: TestVisitor, id: EliBuildId) => {
  const response = await request(editor, `eli-builds/${id}`)
  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(EliBuild)(await response.json())
}

const waitForBuild = async (editor: TestVisitor, id: EliBuildId) => {
  await expect
    .poll(async () => (await readBuild(editor, id)).status, { timeout: 20_000 })
    .toBe('succeeded')
  const result = await readBuild(editor, id)

  if (result.status !== 'succeeded') {
    throw new Error('ELI build did not finish')
  }

  return result
}

const priorEdition = (documentId: ReferenceDocumentId) =>
  runFixture(
    Effect.gen(function* () {
      const sourceRepository = yield* SourceRepository
      const learningContentRepository = yield* LearningContentRepository

      const { id } = yield* sourceRepository.createEdition({
        documentId,
        label: 'Previous base text',
        textKind: 'original',
        effectiveFrom: DateTime.makeUnsafe('2024-01-01'),
        externalUrl: 'https://example.org/previous',
        pdfAssetId: Option.none(),
        availability: 'full_content',
        downloadable: false,
        baseText: Option.none(),
        amendingProvisions: [],
        stateDate: Option.none(),
      })

      yield* learningContentRepository.saveSectionContent({
        editionId: id,
        address: DocumentSectionAddress.make('art:1'),
        parentAddress: Option.none(),
        position: SectionPosition.make(1),
        title: Option.none(),
        marker: Option.none(),
        status: inForceSection,
        content: Option.some(paragraphs('Previous wording.')),
      })

      return id
    }),
  )

test('retries a failed upload without leaving an edition and reuses the successful import', async () => {
  const editor = await manager()
  const forbidden = await signedInAccount(api, { role: staffRole, permissions: [] })
  expect(
    (await request(forbidden, 'eli-builds', 'POST', { identifier: 'DU/2024/725' })).status,
  ).toBe(403)

  const catalogue = await (await request(editor, 'documents?limit=100')).json()

  const buildingLaw = catalogue.data.find(
    (entry: { code: string }) => entry.code === 'prawo-budowlane',
  )

  const previousEditionId = await priorEdition(ReferenceDocumentId.make(buildingLaw.id))
  const editions = `documents/${buildingLaw.id}/editions`
  const before = (await (await request(editor, editions)).json()).meta.total

  failNextStorageWrite = true
  const id = await start(editor, 'https://eli.gov.pl/eli/DU/2024/725/tj')
  await expect.poll(() => storageFailures, { timeout: 10_000 }).toBe(1)
  expect((await (await request(editor, editions)).json()).meta.total).toBe(before)
  expect((await request(forbidden, `eli-builds/${id}`)).status).toBe(403)

  const run = await waitForBuild(editor, id)
  expect(run.report.unitCount).toBeGreaterThan(2_000)
  const duplicate = await waitForBuild(editor, await start(editor, 'DU/2024/725'))
  expect(duplicate.editionId).toBe(run.editionId)
  expect(run.report.comparison).toMatchObject({
    previousEditionId,
    added: expect.arrayContaining(['art:5a']),
    changed: ['art:1'],
    removed: [],
  })
  expect(duplicate.id).toBe(run.id)
  const edition = await (await request(editor, `editions/${run.editionId}`)).json()
  expect(edition).toMatchObject({
    documentId: buildingLaw.id,
    publishedAt: null,
    baseText: 'DU/2024/725',
    textKind: 'official_consolidated',
    availability: 'full_content',
  })
  expect(edition.pdf.pageCount).toBe(93)
  expect((await fetch(edition.pdf.url)).ok).toBe(true)
  expect((await (await request(editor, editions)).json()).meta.total).toBe(before + 1)
})

test('starts a PDF-only draft from a consolidated act without HTML', async () => {
  const editor = await manager()

  const run = await waitForBuild(editor, await start(editor, 'DU/2025/418'))
  expect(run.report).toMatchObject({ unitCount: 0, comparison: null, warnings: [] })
  const edition = await (await request(editor, `editions/${run.editionId}`)).json()
  expect(edition).toMatchObject({
    publishedAt: null,
    availability: 'pdf_only',
    baseText: 'DU/2025/418',
  })
})

test('a permanently failed queue delivery can be retried from admin', async () => {
  const editor = await manager()
  const missingAct = 'DU/1900/1'
  const first = await start(editor, missingAct)

  await expect
    .poll(async () => (await readBuild(editor, first)).status, { timeout: 22_000 })
    .toBe('failed')
  expect(await start(editor, missingAct)).not.toBe(first)
})

test('keeps a PIIB consolidation with missing official HTML unpublished and reports why', async () => {
  const editor = await manager()

  const response = await request(editor, 'eli-builds', 'POST', {
    identifier: 'DU/2025/418',
    amendments: {
      mode: 'listed',
      stateDate: '2026-01-01',
      provisions: [{ identifier: 'DU/2025/1080', article: '41' }],
    },
  })

  expect(response.status, await response.clone().text()).toBe(200)
  const { id } = Schema.decodeUnknownSync(StartedEliBuild)(await response.json())
  const build = await waitForBuild(editor, id)
  expect(build.report.warnings).toEqual(
    expect.arrayContaining([expect.objectContaining({ kind: 'amendment_unresolved' })]),
  )
  const edition = await (await request(editor, `editions/${build.editionId}`)).json()
  expect(edition).toMatchObject({
    label: 'tekst ujednolicony wg wykazu, stan na 2026-01-01',
    textKind: 'editorial_consolidation',
    publishedAt: null,
    amendingProvisions: ['DU/2025/1080 art.41'],
  })
  expect((await request(editor, `editions/${build.editionId}/publish`, 'POST')).status).toBe(409)
})

test('rebuilds the PIIB edition from its dated syllabus and official excerpts when text is available', async () => {
  const editor = await manager()
  withPiibExcerpts = true

  try {
    const response = await request(editor, 'eli-builds', 'POST', {
      identifier: 'DU/2025/418',
      amendments: {
        mode: 'listed',
        stateDate: '2026-01-01',
        provisions: [
          { identifier: 'DU/2025/1080', article: '41' },
          { identifier: 'DU/2025/1535', article: '3' },
          { identifier: 'DU/2025/1847', article: '1' },
        ],
      },
    })

    expect(response.status, await response.clone().text()).toBe(200)
    const { id } = Schema.decodeUnknownSync(StartedEliBuild)(await response.json())
    const { report, editionId } = await waitForBuild(editor, id)
    expect(report.warnings.filter(warning => warning.kind === 'amendment_unresolved')).toEqual([])
    expect([...new Set(report.changes?.map(change => change.identifier))]).toEqual([
      'DU/2025/1080',
      'DU/2025/1535',
    ])
    expect(report.changes?.map(change => change.address)).toEqual(
      expect.arrayContaining([
        'art:29/ust:2/pkt:24',
        'art:29/ust:2/pkt:29',
        'art:29/ust:4/pkt:4',
        'art:62a/ust:5a',
        'art:62a/ust:5a/pkt:2',
        'art:3/pkt:3',
      ]),
    )
    const result = await request(editor, `editions/${editionId}/sections`)
    const { sections } = Schema.decodeUnknownSync(DocumentSectionsResponse)(await result.json())
    const definition = sections.find(section => section.address === 'art:3/pkt:3')
    expect(plainText(definition!.content!.content)).toContain('biogazowni rolniczej')
  } finally {
    withPiibExcerpts = false
  }
})

test('applies recognized fixture instructions in order and records the changed units and unresolved instruction', async () => {
  const editor = await manager()

  const response = await request(editor, 'eli-builds', 'POST', {
    identifier: 'DU/2024/725',
    amendments: {
      mode: 'listed',
      stateDate: '2025-12-01',
      provisions: [{ identifier: 'DU/2025/9999', article: '41' }],
    },
  })

  expect(response.status, await response.clone().text()).toBe(200)
  const { id } = Schema.decodeUnknownSync(StartedEliBuild)(await response.json())
  const { editionId, report } = await waitForBuild(editor, id)
  expect(report.changes).toEqual(
    expect.arrayContaining([
      { identifier: 'DU/2025/9999', article: '41', point: 'pint_1', address: 'art:2' },
      { identifier: 'DU/2025/9999', article: '41', point: 'pint_2', address: 'art:2a' },
      { identifier: 'DU/2025/9999', article: '41', point: 'pint_3', address: 'art:3' },
      { identifier: 'DU/2025/9999', article: '41', point: 'pint_4', address: 'art:2' },
    ]),
  )
  expect(report.warnings).toContainEqual({
    kind: 'amendment_unresolved',
    address: 'art:4',
    instruction: 'DU/2025/9999 art.41 pint_5: w art. 4 skreśla się zdanie drugie.',
  })
  const edition = await (await request(editor, `editions/${editionId}`)).json()
  expect(edition.amendingProvisions).toEqual(['DU/2025/9999 art.41'])

  const repeat = await request(editor, 'eli-builds', 'POST', {
    identifier: 'DU/2024/725',
    amendments: {
      mode: 'listed',
      stateDate: '2025-12-01',
      provisions: [
        { identifier: 'DU/2025/9999', article: '41' },
        { identifier: 'DU/2025/9999', article: '41' },
      ],
    },
  })

  const repeated = Schema.decodeUnknownSync(StartedEliBuild)(await repeat.json())
  expect((await waitForBuild(editor, repeated.id)).editionId).toBe(editionId)

  await runFixture(
    LearningContentRepository.use(repository =>
      repository.saveSectionContent({
        editionId,
        address: DocumentSectionAddress.make('art:2'),
        parentAddress: Option.some(DocumentSectionAddress.make('rozdz:1')),
        position: SectionPosition.make(2),
        title: Option.none(),
        marker: Option.none(),
        status: inForceSection,
        content: Option.some(paragraphs('A differing draft.')),
      }),
    ),
  )

  const rebuild = await request(editor, 'eli-builds', 'POST', {
    identifier: 'DU/2024/725',
    amendments: {
      mode: 'listed',
      stateDate: '2025-12-01',
      provisions: [{ identifier: 'DU/2025/9999', article: '41' }],
    },
  })

  const replacement = Schema.decodeUnknownSync(StartedEliBuild)(await rebuild.json())
  expect((await waitForBuild(editor, replacement.id)).editionId).not.toBe(editionId)
  const path = 'editions/' + editionId
  expect((await request(editor, path + '/publish', 'POST')).status).toBe(409)

  const tree = Schema.decodeUnknownSync(EditionTree)(
    await (await request(editor, path + '/sections')).json(),
  )

  const unit = tree.sections.find(row => row.address === 'art:4')!

  const warning = tree.warnings.find(item => item.kind === 'amendment_unresolved')!

  expect(
    (await request(editor, path + '/sections/remove', 'POST', { address: unit.address })).status,
  ).toBe(409)
  expect((await request(editor, path + '/publish', 'POST')).status).toBe(409)

  const unchanged = await request(editor, path + '/sections', 'PUT', {
    ...unit,
    originalAddress: unit.address,
    position: 1,
    content: unit.content ? Schema.decodeUnknownSync(RichContent)(unit.content.content) : null,
    warning: { buildId: warning.buildId, index: warning.index },
  })

  expect(unchanged.status).toBe(409)

  const saved = await request(editor, path + '/sections', 'PUT', {
    ...unit,
    originalAddress: unit.address,
    position: 1,
    content: paragraphs('Poprawiona treść'),
    warning: { buildId: warning.buildId, index: warning.index },
  })

  expect(saved.status, await saved.clone().text()).toBe(200)

  expect((await request(editor, path + '/publish', 'POST')).status).toBe(200)
})

test('discovers and applies amendments by effective date and exposes the official files in package order', async () => {
  const editor = await manager()

  const response = await request(editor, 'eli-builds', 'POST', {
    identifier: 'DU/2025/9996',
    amendments: { mode: 'by_date', stateDate: '2025-10-01' },
  })

  expect(response.status, await response.clone().text()).toBe(200)
  const { id } = Schema.decodeUnknownSync(StartedEliBuild)(await response.json())
  const { editionId, report } = await waitForBuild(editor, id)
  expect(report.changes?.map(change => change.identifier)).toEqual(['DU/2025/9997', 'DU/2025/9995'])
  expect(report.warnings.map(warning => warning.kind)).toEqual(['article_count_mismatch'])

  const path = `editions/${editionId}`
  const edition = await (await request(editor, path)).json()
  expect((await request(editor, `${path}/publish`, 'POST')).status).toBe(200)
  expect((await request(editor, `${path}/current`, 'POST')).status).toBe(200)

  const learner = await loginForPreparation(api)
  const fixture = await createStudyFixture()
  await learningRequest(
    api,
    learner,
    '/onboarding',
    Schema.encodeSync(CompleteOnboardingPayload)(fixture.config),
  )
  await runFixture(attachPathDocument(fixture.pathId, ReferenceDocumentId.make(edition.documentId)))

  const prefix = `/api/v1/sources/paths/${fixture.pathId}`
  const code = 'eli-du-2025-9996'

  const packageResponse = await learner.jar.fetch(
    new URL(`${prefix}/document-package`, api.baseUrl),
  )

  expect(await packageResponse.json()).toMatchObject({
    documents: expect.arrayContaining([
      expect.objectContaining({ code, availability: 'included' }),
    ]),
  })

  const sectionsResponse = await learner.jar.fetch(
    new URL(`${prefix}/documents/${code}/sections`, api.baseUrl),
  )

  const { sections } = Schema.decodeUnknownSync(DocumentSectionsResponse)(
    await sectionsResponse.json(),
  )

  expect(plainText(sections[0]!.content!.content)).toBe('Ustawa określa warunki ochrony.')

  const viewer = await learner.jar.fetch(new URL(`${prefix}/documents/${code}/pdf`, api.baseUrl))
  expect(viewer.status).toBe(404)

  const downloads = await learner.jar.fetch(
    new URL(`${prefix}/documents/${code}/pdf/download`, api.baseUrl),
  )

  const { files, url } = Schema.decodeUnknownSync(DocumentPdfDownloadResponse)(
    await downloads.json(),
  )

  expect(files?.map(file => file.title)).toEqual([
    'Prawo testowe – Dz.U. 2025 poz. 9996',
    'Zmiana: Dz.U. 2025 poz. 9997',
    'Zmiana: Dz.U. 2025 poz. 9995',
  ])
  expect(url).toBe(files?.[0]?.url)

  const expectedPdfs = ['2025-1080.pdf', '2020-1.pdf', '2024-725.pdf']

  for (const [index, file] of (files ?? []).entries()) {
    const download = await fetch(file.url)

    const expected = await readFile(
      new URL(`../../../test/fixtures/eli/${expectedPdfs[index]}`, import.meta.url),
    )

    expect(download.ok).toBe(true)
    expect(download.headers.get('content-disposition')).toMatch(/attachment; filename=/u)
    expect(Buffer.from(await download.arrayBuffer()).equals(expected)).toBe(true)
  }
})
