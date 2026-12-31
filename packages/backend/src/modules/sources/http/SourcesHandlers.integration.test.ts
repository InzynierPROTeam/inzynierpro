import { expect } from '@effect/vitest'
import { Api } from '@inzpro/api-contracts/api'
import { Unauthenticated } from '@inzpro/api-contracts/middleware/authentication/errors'
import {
  DocumentDownloadNotAllowed,
  ReferenceDocumentNotFound,
} from '@inzpro/api-contracts/modules/learning-content/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationKindId } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { QualificationScopeId } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import { Effect, Layer, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { FetchHttpClient, HttpServer } from 'effect/http'
import { HttpApiClient } from 'effect/http-api'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'
import { examConfiguration } from '~backend/testing/ExamContent.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as Sources from '../layers.js'
import { address, day, section } from '../testing/SourceSamples.js'
import * as SourceWorld from '../testing/SourceWorld.js'

const openPath = QualificationPathId.make('10000000-0000-7000-8000-000000000001')

const code = ReferenceDocumentCode.make('nothing-here')

const designAndWorks = '70000000-0000-7000-8000-000000000001'

const unrestrictedScope = '80000000-0000-7000-8000-000000000001'

const springSession = '90000000-0000-7000-8000-000000000001'

const autumnSession = '90000000-0000-7000-8000-000000000003'

const unlistedSession = '90000000-0000-7000-8000-000000000005'

const buildingLaw = '20000000-0000-7000-8000-000000000001'

const springOnlyDocument = '20000000-0000-7000-8000-000000000003'

type Client = Effect.Success<typeof signedInVisitor>['client']

type Request = Effect.Effect<unknown, { readonly _tag: string }>

const everyRequest = (client: Client, pathId: QualificationPathId): ReadonlyArray<Request> => {
  const sources = client.Sources
  const ofDocument = { params: { qualificationPathId: pathId, code }, query: {} }

  return [
    sources.GetPathScope({ params: { qualificationPathId: pathId } }),
    sources.GetReferenceDocuments({ params: { qualificationPathId: pathId }, query: {} }),
    sources.GetReferenceDocument(ofDocument),
    sources.GetDocumentSections(ofDocument),
    sources.GetDocumentPdf(ofDocument),
    sources.GetDocumentPdfDownload(ofDocument),
    sources.GetDocumentPackageCandidates({ params: { qualificationPathId: pathId } }),
  ]
}

const endpointCount = Object.keys(Api.groups.Sources.endpoints).length

const learner = Effect.gen(function* () {
  const visitor = yield* signedInVisitor

  const { qualificationPathId } = yield* visitor.client.Preparation.CompleteOnboarding({
    payload: examConfiguration,
  })

  return { ...visitor, pathId: qualificationPathId }
})

const publishedOnPath = Effect.fnUntraced(function* (
  pathId: QualificationPathId,
  downloadable: boolean,
) {
  const secureRandom = yield* SecureRandom.SecureRandom
  const documentCode = ReferenceDocumentCode.make(`learner-${yield* secureRandom.uuidV7()}`)
  const documentId = yield* SourceWorld.storedDocument(documentCode)

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'full_content',
    downloadable,
    effectiveFrom: day('2025-01-01'),
    pdfAssetId: Option.some(yield* SourceWorld.storedPdf(downloadable ? 40 : 41)),
  })

  yield* SourceWorld.storedSections(editionId, [section('art:1', { title: 'Scope' })])
  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)
  yield* SourceFixtures.attachPathDocument(pathId, documentId)

  return { documentId, editionId, code: documentCode }
})

const database = onTestDatabase(
  Layer.mergeAll(
    Sources.adapters,
    SqlStoredFiles.layer,
    Qualifications.services.pipe(Layer.provide(Qualifications.adapters)),
  ),
)

integration('SourcesHandlers', shared => {
  shared.layer(database)(it => {
    it.effect('refuses a visitor who is not signed in on every endpoint', () =>
      Effect.gen(function* () {
        const httpServer = yield* HttpServer.HttpServer

        const client = yield* HttpApiClient.make(Api, {
          baseUrl: HttpServer.formatAddress(httpServer.address),
        }).pipe(Effect.provide(FetchHttpClient.layer))

        const refusals = yield* Effect.forEach(everyRequest(client, openPath), request =>
          request.pipe(Effect.asVoid, Effect.flip),
        )

        expect(refusals).toEqual(Array.from({ length: endpointCount }, () => new Unauthenticated()))
      }),
    )

    it.effect('refuses a learner without the path on every endpoint', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor

        const refusals = yield* Effect.forEach(everyRequest(client, openPath), request =>
          request.pipe(Effect.asVoid, Effect.flip),
        )

        expect(refusals).toEqual(
          Array.from({ length: endpointCount }, () => new PathAccessDenied()),
        )
      }),
    )

    it.effect('reads a published document of the path with its text and file', () =>
      Effect.gen(function* () {
        const { client, pathId } = yield* learner
        const published = yield* publishedOnPath(pathId, true)

        const request = {
          params: { qualificationPathId: pathId, code: published.code },
          query: {},
        }

        expect(yield* client.Sources.GetReferenceDocument(request)).toMatchObject({
          document: {
            id: published.documentId,
            edition: { id: published.editionId, downloadable: true },
          },
        })

        const listed = yield* client.Sources.GetReferenceDocuments({
          params: { qualificationPathId: pathId },
          query: { limit: PageLimit.make(100) },
        })

        expect(listed.data.map(document => document.id)).toContain(published.documentId)
        expect(yield* client.Sources.GetDocumentSections(request)).toMatchObject({
          sections: [{ address: address('art:1'), title: 'Scope' }],
        })
        expect((yield* client.Sources.GetDocumentPdf(request)).url).toContain('probe/sources/40')
        expect((yield* client.Sources.GetDocumentPdfDownload(request)).url).toContain(
          published.code,
        )

        const candidates = yield* client.Sources.GetDocumentPackageCandidates({
          params: { qualificationPathId: pathId },
        })

        expect(
          candidates.documents.find(candidate => candidate.id === published.documentId),
        ).toMatchObject({ availability: 'included', pdf: { pageCount: 40 } })
      }),
    )

    it.effect('keeps a learner on the list of their session, or the newest with a notice', () =>
      Effect.gen(function* () {
        const studying = Effect.fnUntraced(function* (sessionId: string) {
          const visitor = yield* signedInVisitor

          const { qualificationPathId } = yield* visitor.client.Preparation.CompleteOnboarding({
            payload: {
              ...examConfiguration,
              qualificationKindId: QualificationKindId.make(designAndWorks),
              qualificationScopeId: QualificationScopeId.make(unrestrictedScope),
              examSessionId: ExamSessionId.make(sessionId),
            },
          })

          const params = { qualificationPathId }

          const listed = yield* visitor.client.Sources.GetReferenceDocuments({
            params,
            query: { limit: PageLimit.make(100) },
          })

          const packaged = yield* visitor.client.Sources.GetDocumentPackageCandidates({ params })
          const scope = yield* visitor.client.Sources.GetPathScope({ params })

          return {
            acts: scope.acts,
            standards: scope.standards,
            listsStandards: listed.data.some(document => document.id === springOnlyDocument),
            packagesStandards: packaged.documents.some(
              document => document.id === springOnlyDocument,
            ),
            buildingLawDepth: listed.data.find(document => document.id === buildingLaw)?.depth,
          }
        })

        expect(yield* studying(springSession)).toEqual({
          acts: { listLabel: 'Wykaz wiosna 2027', isCurrent: true },
          standards: { listLabel: 'Wykaz norm wiosna 2027', isCurrent: true },
          listsStandards: true,
          packagesStandards: true,
          buildingLawDepth: null,
        })

        const autumnList = {
          listsStandards: false,
          packagesStandards: false,
          buildingLawDepth: 'general',
        }

        expect(yield* studying(autumnSession)).toEqual({
          acts: { listLabel: 'Wykaz jesień 2027', isCurrent: true },
          standards: null,
          ...autumnList,
        })
        expect(yield* studying(unlistedSession)).toEqual({
          acts: { listLabel: 'Wykaz jesień 2027', isCurrent: false },
          standards: null,
          ...autumnList,
        })
      }),
    )

    it.effect('does not issue a download the edition does not allow, or an unknown one', () =>
      Effect.gen(function* () {
        const { client, pathId } = yield* learner
        const published = yield* publishedOnPath(pathId, false)
        const params = { qualificationPathId: pathId, code: published.code }

        expect(
          yield* Effect.flip(client.Sources.GetDocumentPdfDownload({ params, query: {} })),
        ).toEqual(new DocumentDownloadNotAllowed())
        expect(
          yield* Effect.flip(
            client.Sources.GetReferenceDocument({
              params,
              query: {
                editionId: DocumentEditionId.make('0198a000-0000-7000-8000-0000000000f4'),
              },
            }),
          ),
        ).toEqual(new ReferenceDocumentNotFound())
      }),
    )
  })
})
