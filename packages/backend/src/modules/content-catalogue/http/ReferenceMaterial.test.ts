import {
  CatalogueDocumentFragment,
  ContentDocumentsResponse,
} from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { DocumentPdfResponse } from '@inzpro/api-contracts/modules/learning-content/responses'
import { noTeamAccess, contentVerifyPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { pdfOnlyAvailability } from '@inzpro/domain/modules/learning-content/document-edition'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { startTestApi, type TestApi } from '~backend/testing/legacy/ApiServer.js'
import {
  addFixturePdfAsset,
  addFixtureReferenceDocument,
  fixturePdfBytes,
} from '~backend/testing/legacy/ContentFixtures.js'
import {
  decodeBody,
  expectRefusal,
  staffAccount,
  writtenQuestionsClient,
} from '~backend/testing/legacy/WrittenQuestionEditing.js'

let api: TestApi
let client: ReturnType<typeof writtenQuestionsClient>

beforeAll(async () => {
  api = await startTestApi()
  client = writtenQuestionsClient(api)
})

afterAll(() => api.close())

const verifier = () =>
  staffAccount(api, { role: staffRole, permissions: [contentVerifyPermission] })

const statute = () =>
  addFixtureReferenceDocument(undefined, {
    sections: [
      { address: 'art:5', title: 'Wymagania podstawowe' },
      { address: 'art:5/ust:1', parentAddress: 'art:5' },
      { address: 'art:5/ust:1/txt:1', parentAddress: 'art:5/ust:1' },
      { address: 'art:5/ust:2', parentAddress: 'art:5' },
      { address: 'art:6', title: 'Dalsze przepisy' },
      { address: 'art:10' },
    ],
  })

describe('reference material for editors', () => {
  test('lists a document with its current edition', async () => {
    const visitor = await verifier()
    const document = await statute()
    const pdfAssetId = await addFixturePdfAsset({ pageCount: 7 })

    const scan = await addFixtureReferenceDocument(undefined, {
      availability: pdfOnlyAvailability,
      pdfAssetId,
    })

    const unpublished = await addFixtureReferenceDocument(undefined, { published: false })

    const editionOf = async (documentId: string) => {
      const page = await decodeBody(ContentDocumentsResponse)(
        await client.send(visitor, `content/documents?id=${documentId}`),
      )

      return page.data[0]?.currentEdition
    }

    expect(await editionOf(document.id)).toEqual({
      id: document.editionId,
      label: `Test-only edition ${document.editionId}`,
      hasStructure: true,
      pageCount: null,
    })
    expect(await editionOf(scan.id)).toMatchObject({ hasStructure: false, pageCount: 7 })
    expect(await editionOf(unpublished.id)).toBeNull()
  })

  test('previews a unit with its nested units', async () => {
    const visitor = await verifier()
    const { id, editionId } = await statute()

    const fragment = await decodeBody(CatalogueDocumentFragment)(
      await client.send(visitor, `content/documents/${id}/fragment?address=art:5`),
    )

    expect(fragment.edition).toEqual({ id: editionId, label: `Test-only edition ${editionId}` })
    expect(fragment.sections.map(section => section.address)).toEqual([
      'art:5',
      'art:5/ust:1',
      'art:5/ust:1/txt:1',
      'art:5/ust:2',
    ])

    await expectRefusal(
      await client.send(visitor, `content/documents/${id}/fragment?address=art:99`),
      404,
      'catalogue_document_material_not_found',
    )
  })

  test('serves the whole current edition in document order', async () => {
    const visitor = await verifier()
    const { id, editionId } = await statute()

    const document = await decodeBody(CatalogueDocumentFragment)(
      await client.send(visitor, `content/documents/${id}/sections`),
    )

    expect(document.edition).toEqual({ id: editionId, label: `Test-only edition ${editionId}` })
    expect(document.sections.map(section => section.address)).toEqual([
      'art:5',
      'art:5/ust:1',
      'art:5/ust:1/txt:1',
      'art:5/ust:2',
      'art:6',
      'art:10',
    ])

    const unpublished = await addFixtureReferenceDocument(undefined, { published: false })

    await expectRefusal(
      await client.send(visitor, `content/documents/${unpublished.id}/sections`),
      404,
      'catalogue_document_material_not_found',
    )
  })

  test('serves the current PDF', async () => {
    const visitor = await verifier()
    const pdfAssetId = await addFixturePdfAsset()

    const scan = await addFixtureReferenceDocument(undefined, {
      availability: pdfOnlyAvailability,
      pdfAssetId,
    })

    const { url } = await decodeBody(DocumentPdfResponse)(
      await client.send(visitor, `content/documents/${scan.id}/pdf`),
    )

    expect(new Uint8Array(await (await fetch(url)).arrayBuffer())).toEqual(fixturePdfBytes)

    await expectRefusal(
      await client.send(visitor, `content/documents/${(await statute()).id}/pdf`),
      404,
      'catalogue_document_material_not_found',
    )
  })

  test('is closed to staff without a content permission', async () => {
    const visitor = await staffAccount(api, noTeamAccess)
    const { id } = await statute()

    for (const path of [
      `content/documents/${id}/fragment?address=art:5`,
      `content/documents/${id}/sections`,
      `content/documents/${id}/pdf`,
    ]) {
      await expectRefusal(await client.send(visitor, path), 403, 'staff_permission_required')
    }
  })
})
