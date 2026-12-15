import { CatalogueDocumentParams } from '@inzpro/api-contracts/modules/content-catalogue/requests'
import {
  SourceDocumentPayload,
  EditionPayload,
  SourcePdfUploadPayload,
  StartEliBuildPayload,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import { EditionParams } from '@inzpro/api-contracts/modules/learning-content/requests'
import { withHttpServer } from '@inzpro/testing/http'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { expect, test } from 'vitest'
import { runApi } from '~api-client/lib/run-api.js'

import {
  createDocument,
  startEliBuild,
  editDocument,
  createEdition,
  editEdition,
  requestSourcePdf,
  confirmSourcePdf,
  getDocument,
  listDocuments,
  getEdition,
  listEditions,
} from './admin-sources.js'
import {
  changeEditionSharing,
  getEditionSections,
  publishEdition,
  setCurrentEdition,
} from './admin-sources.js'

const editionId = Schema.decodeSync(EditionParams)({
  editionId: '21000000-0000-7000-8000-000000000001',
}).editionId

const path: `/${string}` = `/api/v1/admin/sources/editions/${editionId}`
const params = { editionId }

test('source actions use the selected edition and send only sharing settings', () =>
  withHttpServer(
    [
      HttpRouter.route('GET', `${path}/sections`, HttpServerResponse.jsonUnsafe({ sections: [] })),
      HttpRouter.route('POST', `${path}/publish`, HttpServerResponse.jsonUnsafe({ id: editionId })),
      HttpRouter.route('POST', `${path}/current`, HttpServerResponse.jsonUnsafe({ id: editionId })),
      HttpRouter.route(
        'PUT',
        `${path}/sharing`,
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(yield* request.json.pipe(Effect.orDie)).toEqual({
            downloadable: true,
            availability: 'pdf_only',
          })

          return HttpServerResponse.jsonUnsafe({ id: editionId })
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(await runApi(getEditionSections({ params }), httpClient)).toEqual({ sections: [] })
      expect(await runApi(publishEdition({ params }), httpClient)).toEqual({ id: editionId })
      expect(await runApi(setCurrentEdition({ params }), httpClient)).toEqual({ id: editionId })
      expect(
        await runApi(
          changeEditionSharing({
            params,
            payload: { downloadable: true, availability: 'pdf_only' },
          }),
          httpClient,
        ),
      ).toEqual({ id: editionId })
    },
  ))

const documentParams = Schema.decodeSync(CatalogueDocumentParams)({
  documentId: '20000000-0000-7000-8000-000000000001',
})

const documentPath = `/api/v1/admin/sources/documents/${documentParams.documentId}` as const

const documentPayload = Schema.decodeSync(SourceDocumentPayload)({
  kind: 'statute',
  title: 'Prawo budowlane',
  code: 'pb',
  abbreviation: 'PB',
  description: null,
  eliIdentifier: 'DU/1994/414',
})

const editionPayload = Schema.decodeSync(EditionPayload)({
  label: 'Projekt',
  textKind: 'original',
  availability: 'metadata_only',
  downloadable: false,
  externalUrl: 'https://example.org/',
  effectiveFrom: '2025-01-01T00:00:00.000Z',
  baseText: null,
  stateDate: null,
  amendingProvisions: [],
  pdfAssetId: null,
})

test('documents and editions use the corresponding collection and detail paths', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/sources/documents',
        HttpServerResponse.jsonUnsafe({ id: documentParams.documentId }),
      ),
      HttpRouter.route(
        'PUT',
        documentPath,
        HttpServerResponse.jsonUnsafe({ id: documentParams.documentId }),
      ),
      HttpRouter.route(
        'POST',
        `${documentPath}/editions`,
        HttpServerResponse.jsonUnsafe({ id: editionId }),
      ),
      HttpRouter.route('PUT', path, HttpServerResponse.jsonUnsafe({ id: editionId })),
      HttpRouter.route(
        'GET',
        documentPath,
        HttpServerResponse.jsonUnsafe({
          ...documentPayload,
          id: documentParams.documentId,
          currentEditionId: null,
        }),
      ),
      HttpRouter.route(
        'GET',
        path,
        HttpServerResponse.jsonUnsafe({
          ...editionPayload,
          ...documentParams,
          id: editionId,
          pdf: null,
          publishedAt: null,
        }),
      ),
      HttpRouter.route(
        'GET',
        '/api/v1/admin/sources/documents',
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { page: 1, limit: 20, total: 0, offset: 0 },
        }),
      ),
      HttpRouter.route(
        'GET',
        `${documentPath}/editions`,
        HttpServerResponse.jsonUnsafe({
          data: [],
          meta: { page: 1, limit: 20, total: 0, offset: 0 },
        }),
      ),
    ],
    async ({ httpClient }) => {
      const document = await runApi(createDocument({ payload: documentPayload }), httpClient)
      expect(
        await runApi(
          editDocument({ params: documentParams, payload: documentPayload }),
          httpClient,
        ),
      ).toEqual(document)
      expect(await runApi(getDocument({ params: documentParams }), httpClient)).toMatchObject(
        documentPayload,
      )

      const edition = await runApi(
        createEdition({ params: documentParams, payload: editionPayload }),
        httpClient,
      )

      expect(await runApi(editEdition({ params, payload: editionPayload }), httpClient)).toEqual(
        edition,
      )
      expect(await runApi(getEdition({ params }), httpClient)).toMatchObject(editionPayload)
      expect((await runApi(listDocuments({ query: {} }), httpClient)).data).toEqual([])
      expect(
        (await runApi(listEditions({ params: documentParams, query: {} }), httpClient)).data,
      ).toEqual([])
    },
  ))

test('PDF confirmation returns the page count for the signed asset', () =>
  withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/sources/uploads',
        HttpServerResponse.jsonUnsafe({
          assetId: '22000000-0000-7000-8000-000000000001',
          uploadUrl: 'https://example.org/file',
          expiresAt: '2026-01-01T00:00:00.000Z',
        }),
      ),
      HttpRouter.route(
        'POST',
        '/api/v1/admin/sources/uploads/22000000-0000-7000-8000-000000000001/confirmation',
        HttpServerResponse.jsonUnsafe({ id: '22000000-0000-7000-8000-000000000001', pageCount: 2 }),
      ),
    ],
    async ({ httpClient }) => {
      const { assetId } = await runApi(
        requestSourcePdf({ payload: Schema.decodeSync(SourcePdfUploadPayload)({ size: 512 }) }),
        httpClient,
      )

      expect(await runApi(confirmSourcePdf({ params: { assetId } }), httpClient)).toEqual({
        id: assetId,
        pageCount: 2,
      })
    },
  ))

test('starting an ELI build sends the supplied link and returns the build id', () => {
  const id = '21000000-0000-7000-8000-000000000001'

  const payload = Schema.decodeSync(StartEliBuildPayload)({
    identifier: 'https://eli.gov.pl/eli/DU/2024/725/tj',
  })

  return withHttpServer(
    [
      HttpRouter.route(
        'POST',
        '/api/v1/admin/sources/eli-builds',
        Effect.gen(function* () {
          const request = yield* HttpServerRequest.HttpServerRequest
          expect(yield* request.json.pipe(Effect.orDie)).toEqual(payload)

          return HttpServerResponse.jsonUnsafe({ id })
        }),
      ),
    ],
    async ({ httpClient }) => {
      expect(await runApi(startEliBuild({ payload }), httpClient)).toEqual({ id })
    },
  )
})
