import {
  ContentUpload,
  SavedEdition,
  SavedDocument,
} from '@inzpro/api-contracts/modules/learning-content/responses'
import { bytesPerMebibyte } from '@inzpro/domain/common/bytes'
import {
  contentEditPermission,
  sourcesManagePermission,
  workItemsHandlePermission,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { PDFDocument } from 'pdf-lib'
import { beforeAll, afterAll, test, expect } from 'vitest'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { signedInAccount } from '~backend/testing/legacy/ContentAssets.js'
import { addFixtureReferenceDocument } from '~backend/testing/legacy/ContentFixtures.js'
import { createStudyFixture } from '~backend/testing/legacy/PreparationFixtures.js'

let api: TestApi

beforeAll(async () => {
  api = await startTestApi()
})

afterAll(() => api.close())

const manager = () =>
  signedInAccount(api, { role: staffRole, permissions: [sourcesManagePermission] })

const request = (visitor: TestVisitor, path: string, method = 'GET', payload?: string) =>
  visitor.jar.fetch(new URL('/api/v1/admin/sources/' + path, api.baseUrl), {
    method,
    headers: { 'content-type': 'application/json' },
    body: payload ?? null,
  })

const documentInput = () => ({
  kind: 'statute',
  code: SecureRandom.uuidV7Unsafe(),
  title: 'Prawo budowlane',
  abbreviation: 'PB',
  description: null,
  eliIdentifier: null,
})

test('handling work items does not grant access to sources', async () => {
  const handler = await signedInAccount(api, {
    role: staffRole,
    permissions: [workItemsHandlePermission],
  })

  expect((await request(handler, 'documents')).status).toBe(403)
  expect(
    (await request(handler, 'documents', 'POST', JSON.stringify(documentInput()))).status,
  ).toBe(403)
})

test('only source managers can create, list and edit reference documents', async () => {
  const editor = await signedInAccount(api, {
    role: staffRole,
    permissions: [contentEditPermission],
  })

  const input = { ...documentInput(), eliIdentifier: 'https://eli.gov.pl/eli/DU/1994/999999/ogl' }
  expect((await request(editor, 'documents', 'POST', JSON.stringify(input))).status).toBe(403)
  expect((await request(editor, 'documents')).status).toBe(403)
  const visitor = await manager()
  const created = await request(visitor, 'documents', 'POST', JSON.stringify(input))
  expect(created.status, await created.clone().text()).toBe(200)
  const { id } = Schema.decodeUnknownSync(SavedDocument)(await created.json())
  const path = 'documents/' + id
  expect((await request(editor, path)).status).toBe(403)
  expect((await request(editor, path, 'PUT', JSON.stringify(input))).status).toBe(403)
  expect((await request(visitor, 'documents', 'POST', JSON.stringify(input))).status).toBe(409)
  expect(await (await request(visitor, path)).json()).toMatchObject({
    ...input,
    eliIdentifier: 'DU/1994/999999',
  })
  const duplicateEli = { ...documentInput(), eliIdentifier: 'DU/1994/999999' }
  expect((await request(visitor, 'documents', 'POST', JSON.stringify(duplicateEli))).status).toBe(
    409,
  )
  const edited = { ...input, title: 'Ustawa', eliIdentifier: null }
  expect((await request(visitor, path, 'PUT', JSON.stringify(edited))).status).toBe(200)
  expect(await (await request(visitor, path)).json()).toMatchObject(edited)
  expect(await (await request(visitor, 'documents?limit=1')).json()).toMatchObject({
    meta: { limit: 1 },
  })
})

const createDocument = async (visitor: TestVisitor) => {
  const response = await request(visitor, 'documents', 'POST', JSON.stringify(documentInput()))
  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(SavedDocument)(await response.json())
}

const editionInput = {
  label: 'Tekst jednolity',
  textKind: 'editorial_consolidation',
  effectiveFrom: '2025-03-01T00:00:00.000Z',
  externalUrl: 'https://eli.gov.pl/eli/DU/1994/414/ogl',
  pdfAssetId: null,
  availability: 'metadata_only',
  downloadable: false,
  baseText: 'DU/2025/418',
  amendingProvisions: ['DU/2025/1080 art.41'],
  stateDate: '2025-09-01T00:00:00.000Z',
}

test('only published editions can become current and publication freezes everything except sharing', async () => {
  const visitor = await manager()
  const { id } = await createDocument(visitor)
  const path = 'documents/' + id
  const editions = path + '/editions'
  const draft = await request(visitor, editions, 'POST', JSON.stringify(editionInput))
  expect(draft.status, await draft.clone().text()).toBe(200)

  const { id: editionId } = Schema.decodeUnknownSync(SavedEdition)(await draft.json())

  const edition = 'editions/' + editionId

  const editor = await signedInAccount(api, {
    role: staffRole,
    permissions: [contentEditPermission],
  })

  expect((await request(editor, editions)).status).toBe(403)
  expect((await request(editor, editions, 'POST', JSON.stringify(editionInput))).status).toBe(403)
  expect((await request(editor, edition)).status).toBe(403)
  expect((await request(editor, edition + '/sections')).status).toBe(403)
  expect((await request(editor, edition, 'PUT', JSON.stringify(editionInput))).status).toBe(403)
  expect((await request(editor, edition + '/current', 'POST')).status).toBe(403)
  expect(
    (
      await request(
        editor,
        edition + '/sharing',
        'PUT',
        JSON.stringify({ availability: 'metadata_only', downloadable: false }),
      )
    ).status,
  ).toBe(403)
  expect((await request(editor, edition + '/publish', 'POST')).status).toBe(403)
  expect((await request(visitor, edition + '/current', 'POST')).status).toBe(409)
  const edited = { ...editionInput, label: 'Wydanie pierwsze' }
  expect((await request(visitor, edition, 'PUT', JSON.stringify(edited))).status).toBe(200)
  expect((await request(visitor, edition + '/publish', 'POST')).status).toBe(200)
  expect((await request(visitor, edition, 'PUT', JSON.stringify(editionInput))).status).toBe(409)
  expect((await request(visitor, edition + '/current', 'POST')).status).toBe(200)
  expect(
    (
      await request(
        visitor,
        edition + '/sharing',
        'PUT',
        JSON.stringify({ availability: 'full_content', downloadable: false }),
      )
    ).status,
  ).toBe(409)
  expect(await (await request(visitor, path)).json()).toMatchObject({ currentEditionId: editionId })
  expect(
    (
      await request(
        visitor,
        edition + '/sharing',
        'PUT',
        JSON.stringify({ availability: 'pdf_only', downloadable: true }),
      )
    ).status,
  ).toBe(409)
  expect(
    (
      await request(
        visitor,
        edition + '/sharing',
        'PUT',
        JSON.stringify({ availability: 'metadata_only', downloadable: true }),
      )
    ).status,
  ).toBe(409)
  expect(await (await request(visitor, edition)).json()).toMatchObject(edited)
  expect(await (await request(visitor, editions)).json()).toMatchObject({
    data: [{ id: editionId }],
    meta: { total: 1 },
  })
})

test('source PDF uploads enforce 100 MB and read the actual page count on confirmation', async () => {
  const visitor = await manager()

  const editor = await signedInAccount(api, {
    role: staffRole,
    permissions: [contentEditPermission],
  })

  const issue = (user: TestVisitor, size: number) =>
    request(user, 'uploads', 'POST', JSON.stringify({ size }))

  const limit = 100 * bytesPerMebibyte
  expect((await issue(editor, 1)).status).toBe(403)
  expect((await issue(visitor, limit + 1)).status).toBe(400)
  expect((await issue(visitor, limit)).status).toBe(200)

  const upload = async (bytes: Uint8Array) => {
    const issued = await issue(visitor, bytes.byteLength)

    const { uploadUrl, assetId } = Schema.decodeUnknownSync(Schema.toCodecJson(ContentUpload))(
      await issued.json(),
    )

    const stored = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'content-type': 'application/pdf' },
      body: new Uint8Array(bytes),
    })

    expect(stored.status).toBe(200)

    return 'uploads/' + assetId + '/confirmation'
  }

  const bad = await upload(new TextEncoder().encode('not a PDF'))
  expect((await request(visitor, bad, 'POST')).status).toBe(422)
  const pdf = await PDFDocument.create()
  pdf.addPage()
  pdf.addPage()
  const confirm = await upload(await pdf.save())
  expect((await request(editor, confirm, 'POST')).status).toBe(403)
  const confirmed = await request(visitor, confirm, 'POST')
  expect(confirmed.status, await confirmed.clone().text()).toBe(200)
  const result = await confirmed.json()
  expect(result).toMatchObject({ pageCount: 2 })
  expect(await (await request(visitor, confirm, 'POST')).json()).toEqual(result)
  const { id: pdfAssetId } = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }))(result)
  const { id } = await createDocument(visitor)

  const edition = await request(
    visitor,
    'documents/' + id + '/editions',
    'POST',
    JSON.stringify({ ...editionInput, availability: 'pdf_only', pdfAssetId }),
  )

  expect(edition.status, await edition.clone().text()).toBe(200)
  const { id: editionId } = Schema.decodeUnknownSync(SavedEdition)(await edition.json())
  expect(await (await request(visitor, 'editions/' + editionId)).json()).toMatchObject({
    pdfAssetId,
    pdf: { pageCount: 2 },
  })
})

test('source managers browse an edition in document order and cannot publish empty full content', async () => {
  const visitor = await manager()
  const { pathId } = await createStudyFixture()

  const doc = await addFixtureReferenceDocument(pathId, {
    sections: [
      { address: 'art:1', title: 'Zakres' },
      { address: 'art:1/ust:1', parentAddress: 'art:1', title: 'Cel' },
    ],
  })

  expect(
    await (await request(visitor, 'editions/' + doc.editionId + '/sections')).json(),
  ).toMatchObject({
    sections: [{ address: 'art:1' }, { address: 'art:1/ust:1', parentAddress: 'art:1' }],
  })
  expect(
    (await request(visitor, 'editions/' + SecureRandom.uuidV7Unsafe() + '/sections')).status,
  ).toBe(404)
  const { id } = await createDocument(visitor)

  const edition = await request(
    visitor,
    'documents/' + id + '/editions',
    'POST',
    JSON.stringify({ ...editionInput, availability: 'full_content' }),
  )

  const { id: editionId } = Schema.decodeUnknownSync(SavedEdition)(await edition.json())
  expect((await request(visitor, 'editions/' + editionId + '/publish', 'POST')).status).toBe(409)
})

test('edition pages stay scoped to the document and order newest effective dates first', async () => {
  const visitor = await manager()
  const { id } = await createDocument(visitor)
  const path = 'documents/' + id + '/editions'
  await request(visitor, path, 'POST', JSON.stringify(editionInput))
  await request(
    visitor,
    path,
    'POST',
    JSON.stringify({ ...editionInput, label: 'Nowsze', effectiveFrom: '2026-03-01T00:00:00.000Z' }),
  )
  expect(await (await request(visitor, path + '?limit=1')).json()).toMatchObject({
    data: [{ label: 'Nowsze' }],
    meta: { total: 2 },
  })
  expect(await (await request(visitor, path + '?limit=1&page=2')).json()).toMatchObject({
    data: [{ label: editionInput.label }],
    meta: { total: 2, page: 2, offset: 1 },
  })
})

test.each(['original', 'official_consolidated'])(
  'an amended draft cannot be published as %s',
  async textKind => {
    const visitor = await manager()
    const { id } = await createDocument(visitor)

    const created = await request(
      visitor,
      'documents/' + id + '/editions',
      'POST',
      JSON.stringify({ ...editionInput, textKind }),
    )

    const { id: editionId } = Schema.decodeUnknownSync(SavedEdition)(await created.json())
    const path = 'editions/' + editionId
    expect((await request(visitor, path + '/publish', 'POST')).status).toBe(409)
    expect(await (await request(visitor, path)).json()).toMatchObject({ publishedAt: null })
  },
)

test('draft edits move descendants, reject invalid parents and freeze the tree on publication', async () => {
  const visitor = await manager()
  const { pathId } = await createStudyFixture()

  const doc = await addFixtureReferenceDocument(pathId, {
    published: false,
    sections: [
      { address: 'art:1', title: 'Zakres' },
      { address: 'art:1/ust:1', parentAddress: 'art:1', title: 'Cel' },
    ],
  })

  const path = 'editions/' + doc.editionId

  const save = async (originalAddress: string | null, address: string) =>
    (
      await request(
        visitor,
        path + '/sections',
        'PUT',
        JSON.stringify({
          originalAddress,
          address,
          parentAddress: null,
          position: 1,
          title: 'Zmiana',
          marker: 'Art. 2.',
          status: 'in_force',
          content: null,
          warning: null,
        }),
      )
    ).status

  expect(await save(null, 'txt:1')).toBe(409)
  expect(await save(null, 'art:3/ust:1')).toBe(409)
  expect(
    (await Promise.all([save(null, 'art:3'), save(null, 'art:3')])).sort(
      (left, right) => left - right,
    ),
  ).toEqual([200, 409])
  expect(await save('art:1', 'art:3')).toBe(409)
  expect(await save('art:1', 'art:2')).toBe(200)
  expect(await (await request(visitor, path + '/sections')).json()).toMatchObject({
    sections: [
      { address: 'art:2' },
      { address: 'art:2/ust:1', parentAddress: 'art:2' },
      { address: 'art:3' },
    ],
  })

  const relocation = JSON.stringify({
    fromAddress: 'art:1',
    toAddress: 'art:2',
    reason: 'Zmiana numeracji',
  })

  expect((await request(visitor, path + '/relocations', 'POST', relocation)).status).toBe(200)
  expect((await request(visitor, path + '/relocations', 'POST', relocation)).status).toBe(409)
  expect(
    (
      await request(
        visitor,
        path + '/sections/remove',
        'POST',
        JSON.stringify({ address: 'art:2' }),
      )
    ).status,
  ).toBe(200)
  expect(await (await request(visitor, path + '/sections')).json()).toMatchObject({
    sections: [{ address: 'art:3' }],
    relocations: [],
  })
  expect(
    (
      await request(
        visitor,
        path + '/relocations',
        'POST',
        JSON.stringify({ fromAddress: 'art:4', toAddress: 'art:3', reason: 'Korekta' }),
      )
    ).status,
  ).toBe(200)
  expect(await (await request(visitor, path + '/relocations?page=1&limit=1')).json()).toMatchObject(
    { meta: { total: 2 }, data: [{ fromAddress: 'art:4' }] },
  )
  expect(await (await request(visitor, path + '/relocations?page=2&limit=1')).json()).toMatchObject(
    {
      meta: { total: 2, offset: 1 },
      data: [{ fromAddress: 'art:1', toAddress: 'art:2', reason: 'Zmiana numeracji' }],
    },
  )
  expect((await request(visitor, path + '/publish', 'POST')).status).toBe(200)
  expect(await save('art:3', 'art:4')).toBe(409)
})

test('editions with equal effective dates only compare with lower IDs', async () => {
  const visitor = await manager()
  const { id } = await createDocument(visitor)

  const create = async (label: string) => {
    const draft = await request(
      visitor,
      'documents/' + id + '/editions',
      'POST',
      JSON.stringify({ ...editionInput, label }),
    )

    const { id: editionId } = Schema.decodeUnknownSync(SavedEdition)(await draft.json())
    expect(
      (
        await request(
          visitor,
          'editions/' + editionId + '/sections',
          'PUT',
          JSON.stringify({
            originalAddress: null,
            address: 'art:1',
            parentAddress: null,
            position: 1,
            title: label,
            marker: 'Art. 1.',
            status: 'in_force',
            content: null,
            warning: null,
          }),
        )
      ).status,
    ).toBe(200)

    return editionId
  }

  const [first, second] = [await create('A'), await create('B')].sort()
  expect(await (await request(visitor, 'editions/' + first + '/sections')).json()).toMatchObject({
    previousEditionId: null,
  })
  expect(await (await request(visitor, 'editions/' + second + '/sections')).json()).toMatchObject({
    previousEditionId: first,
  })
})
