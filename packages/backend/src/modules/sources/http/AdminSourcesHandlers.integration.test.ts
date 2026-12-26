import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import {
  EliBuildNotFound,
  ReferenceDocumentNotFound,
  RelocationRefused,
  SourceConflict,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import {
  EditionPayload,
  SaveUnitPayload,
  SourceDocumentPayload,
  StartEliBuildPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  contentEditPermission,
  noTeamAccess,
  sourcesManagePermission,
  type UserAccess,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffModule, staffVisitor } from '~backend/testing/StaffVisitors.js'

const documentId = ReferenceDocumentId.make('0198a000-0000-7000-8000-0000000000f1')

const editionId = DocumentEditionId.make('0198a000-0000-7000-8000-0000000000f2')

const buildId = EliBuildId.make('0198a000-0000-7000-8000-0000000000f3')

const address = DocumentSectionAddress.make('art:1')

const documentOf = (code: string) =>
  Schema.decodeSync(SourceDocumentPayload)({
    kind: 'statute',
    code,
    abbreviation: 'PB',
    title: 'Building law',
    description: null,
    eliIdentifier: null,
  })

const editionFrom = (effectiveFrom: string) =>
  Schema.decodeSync(EditionPayload)({
    label: '2025',
    textKind: 'original',
    effectiveFrom,
    externalUrl: 'https://example.org/act',
    pdfAssetId: null,
    baseText: null,
    amendingProvisions: [],
    stateDate: null,
    availability: 'full_content',
    downloadable: false,
  })

const edition = editionFrom('2025-01-01T00:00:00.000Z')

const unit = Schema.decodeSync(SaveUnitPayload)({
  originalAddress: null,
  address: 'art:1',
  parentAddress: null,
  position: 1,
  title: 'Scope',
  marker: 'Art. 1.',
  status: 'in_force',
  content: null,
  warning: null,
})

const relocation = { fromAddress: address, toAddress: address, reason: 'moved' }

const build = Schema.decodeSync(StartEliBuildPayload)({ identifier: 'DU/1902/1' })

type Client = Effect.Success<ReturnType<typeof staffVisitor>>['client']

type Request = Effect.Effect<unknown, { readonly _tag: string }>

const everyRequest = (client: Client): ReadonlyArray<Request> => {
  const sources = client.AdminSources
  const ofDocument = { params: { documentId } }
  const ofEdition = { params: { editionId } }

  return [
    sources.StartEliBuild({ payload: build }),
    sources.GetEliBuild({ params: { buildId } }),
    sources.ListDocuments({ query: {} }),
    sources.GetDocument(ofDocument),
    sources.CreateDocument({ payload: documentOf('refused') }),
    sources.EditDocument({ ...ofDocument, payload: documentOf('refused') }),
    sources.ListRelocations({ ...ofEdition, query: {} }),
    sources.ListEditions({ ...ofDocument, query: {} }),
    sources.GetEdition(ofEdition),
    sources.GetEditionSections(ofEdition),
    sources.CreateEdition({ ...ofDocument, payload: edition }),
    sources.EditEdition({ ...ofEdition, payload: edition }),
    sources.SaveUnit({ ...ofEdition, payload: unit }),
    sources.RemoveUnit({ ...ofEdition, payload: { address } }),
    sources.RecordRelocation({ ...ofEdition, payload: relocation }),
    sources.PublishEdition(ofEdition),
    sources.ChangeEditionSharing({ ...ofEdition, payload: edition }),
  ]
}

const refusalsOf = (client: Client) =>
  Effect.forEach(everyRequest(client), request => request.pipe(Effect.asVoid, Effect.flip))

const endpointCount = Object.keys(Api.groups.AdminSources.endpoints).length

const sourceManager = staffVisitor({ role: staffRole, permissions: [sourcesManagePermission] })

integration('AdminSourcesHandlers', shared => {
  shared.layer(onTestDatabase(staffModule))(it => {
    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        expect(yield* refusalsOf(client)).toEqual(
          Array.from({ length: endpointCount }, () => new Unauthenticated()),
        )
      }),
    )

    it.effect.each<{ situation: string; access: UserAccess }>([
      { situation: 'a user', access: noTeamAccess },
      {
        situation: 'staff who edit content and handle work items',
        access: {
          role: staffRole,
          permissions: [contentEditPermission, workItemsHandlePermission],
        },
      },
    ])('refuses $situation on every endpoint', ({ access }) =>
      Effect.gen(function* () {
        const { client } = yield* staffVisitor(access)

        expect(yield* refusalsOf(client)).toEqual(
          Array.from({ length: endpointCount }, () => new StaffPermissionRequired()),
        )
      }),
    )

    it.effect('takes an edition from draft to publication, which freezes its text', () =>
      Effect.gen(function* () {
        const { client } = yield* sourceManager
        const sources = client.AdminSources
        const secureRandom = yield* SecureRandom.SecureRandom
        const code = `admin-${yield* secureRandom.uuidV7()}`
        const document = yield* sources.CreateDocument({ payload: documentOf(code) })
        const ofDocument = { params: { documentId: document.id } }

        expect(yield* Effect.flip(sources.CreateDocument({ payload: documentOf(code) }))).toEqual(
          new SourceConflict(),
        )

        yield* sources.EditDocument({
          ...ofDocument,
          payload: { ...documentOf(code), title: 'Renamed' },
        })

        expect(yield* sources.GetDocument(ofDocument)).toMatchObject({ title: 'Renamed' })
        expect((yield* sources.ListDocuments({ query: {} })).meta.total).toBeGreaterThan(0)

        const draft = yield* sources.CreateEdition({ ...ofDocument, payload: edition })
        const ofDraft = { params: { editionId: draft.id } }

        expect(yield* Effect.flip(sources.PublishEdition(ofDraft))).toEqual(new SourceConflict())

        yield* sources.EditEdition({ ...ofDraft, payload: { ...edition, label: 'Edited' } })
        yield* sources.SaveUnit({ ...ofDraft, payload: unit })
        yield* sources.SaveUnit({
          ...ofDraft,
          payload: {
            ...unit,
            address: DocumentSectionAddress.make('art:2'),
            position: SectionPosition.make(2),
          },
        })
        yield* sources.RemoveUnit({
          ...ofDraft,
          payload: { address: DocumentSectionAddress.make('art:2') },
        })
        expect(
          yield* Effect.flip(
            sources.RecordRelocation({
              ...ofDraft,
              payload: { ...relocation, fromAddress: DocumentSectionAddress.make('art:9') },
            }),
          ),
        ).toEqual(new RelocationRefused({ reason: 'no_previous_edition' }))
        expect(yield* sources.GetEditionSections(ofDraft)).toMatchObject({
          sections: [{ address: 'art:1', title: 'Scope' }],
          previousEditionId: null,
          warnings: [],
        })

        yield* sources.PublishEdition(ofDraft)
        yield* sources.ChangeEditionSharing({
          ...ofDraft,
          payload: { availability: 'metadata_only', downloadable: false },
        })

        expect(yield* sources.GetEdition(ofDraft)).toMatchObject({
          label: 'Edited',
          availability: 'metadata_only',
          pdf: null,
          reviewBuildId: null,
        })
        expect(yield* Effect.flip(sources.SaveUnit({ ...ofDraft, payload: unit }))).toEqual(
          new SourceConflict(),
        )

        const later = yield* sources.CreateEdition({
          ...ofDocument,
          payload: editionFrom('2026-01-01T00:00:00.000Z'),
        })

        const ofLater = { params: { editionId: later.id } }
        const moved = DocumentSectionAddress.make('art:3')

        yield* sources.SaveUnit({ ...ofLater, payload: { ...unit, address: moved } })
        yield* sources.RecordRelocation({
          ...ofLater,
          payload: { ...relocation, toAddress: moved },
        })

        expect((yield* sources.ListRelocations({ ...ofLater, query: {} })).meta.total).toBe(1)

        const editions = yield* sources.ListEditions({ ...ofDocument, query: {} })

        expect(editions.data.map(row => row.id)).toEqual([later.id, draft.id])
      }),
    )

    it.effect('answers that what was never stored does not exist', () =>
      Effect.gen(function* () {
        const { client } = yield* sourceManager
        const sources = client.AdminSources

        expect(yield* Effect.flip(sources.GetDocument({ params: { documentId } }))).toEqual(
          new ReferenceDocumentNotFound(),
        )
        expect(yield* Effect.flip(sources.PublishEdition({ params: { editionId } }))).toEqual(
          new ReferenceDocumentNotFound(),
        )
        expect(yield* Effect.flip(sources.GetEliBuild({ params: { buildId } }))).toEqual(
          new EliBuildNotFound(),
        )
      }),
    )

    it.effect('queues one build for an act that is asked for twice', () =>
      Effect.gen(function* () {
        const { client } = yield* sourceManager
        const sources = client.AdminSources
        const payload = { identifier: build.identifier }
        const first = yield* sources.StartEliBuild({ payload })

        expect(yield* sources.StartEliBuild({ payload })).toEqual(first)
        expect(yield* sources.GetEliBuild({ params: { buildId: first.id } })).toMatchObject({
          status: 'queued',
        })
      }),
    )
  })
})
