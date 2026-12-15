import type { StartEliBuildPayload } from '@inzpro/api-contracts/modules/learning-content/requests'
import { StartedEliBuild, EliBuild } from '@inzpro/api-contracts/modules/learning-content/responses'
import { databaseLayerFromConfig } from '@inzpro/db'
import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Exit, Layer, Option, Schema, Scope } from 'effect'
import { HttpClient } from 'effect/http'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { workerApplication } from '~api/layers.js'
import { jobQueueStoreLayer } from '~api/lib/job-queue.js'
import { startTestApi, type TestApi, type TestVisitor } from '~api/test/api-server.js'
import { signedInAccount } from '~api/test/content-assets.js'
import { recordedEli } from '~api/test/eli-fixtures.js'
import { runFixture } from '~api/test/run-fixture.js'

import { processEliBuilds } from '../application/eli-build.job.js'
import { FileStorageError } from '../application/errors.js'
import { FileStorage } from '../application/file-storage.service.js'
import { LearningContentRepository } from '../application/learning-content.repository.js'
import { SourceRepository } from '../application/source.repository.js'
import { SectionPosition } from '../domain/learning-content.model.js'
import * as LearningContent from '../layers.js'

let api: TestApi
const scope = Scope.makeUnsafe()
let failNextStorageWrite = false
let storageFailures = 0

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
            Layer.provide(Layer.succeed(HttpClient.HttpClient, recordedEli)),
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
  payload?: typeof StartEliBuildPayload.Encoded,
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

  const catalogue = await (await request(editor, 'documents')).json()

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
