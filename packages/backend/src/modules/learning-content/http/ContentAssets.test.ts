import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { UploadedImage } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  contentEditPermission,
  noTeamAccess,
  sourcesManagePermission,
  type UserAccess,
} from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { maxImageUploadSize } from '@inzpro/domain/modules/learning-content/content-asset'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { jpegBytes, pngBytes, webpBytes } from '~backend/testing/ImageFixtures.js'
import { startTestApi, type TestApi, type TestVisitor } from '~backend/testing/legacy/ApiServer.js'
import { contentAssetsClient, signedInAccount } from '~backend/testing/legacy/ContentAssets.js'
import { activityOf } from '~backend/testing/legacy/WrittenQuestionEditing.js'

const adminOrigin = 'http://localhost:8102'

type Client = ReturnType<typeof contentAssetsClient>

let api: TestApi
let requestUpload: Client['requestUpload']
let confirm: Client['confirm']
let issue: Client['issue']
let put: Client['put']
let upload: Client['upload']

beforeAll(async () => {
  api = await startTestApi()
  ;({ requestUpload, confirm, issue, put, upload } = contentAssetsClient(api))
})

afterAll(() => api.close())

const account = (access: UserAccess) => signedInAccount(api, access)

const editor = () => account({ role: staffRole, permissions: [contentEditPermission] })

const confirmed = async (visitor: TestVisitor, assetId: string) => {
  const response = await confirm(visitor, assetId)

  expect(response.status, await response.clone().text()).toBe(200)

  return Schema.decodeUnknownSync(UploadedImage)(await response.json())
}

const served = async (url: string) => {
  const response = await fetch(url)

  return {
    mediaType: response.headers.get('content-type'),
    body: new Uint8Array(await response.arrayBuffer()),
  }
}

type Refusal = { readonly type: string; readonly reason?: string }

const expectRefusal = async (response: Response, status: number, body: Refusal) => {
  expect(response.status, await response.clone().text()).toBe(status)
  expect(await response.json()).toMatchObject(body)
}

describe('image upload', () => {
  test.each([
    ['image/png', pngBytes(640, 360)],
    ['image/jpeg', jpegBytes(320, 200)],
    ['image/webp', webpBytes(48, 32)],
  ])('a %s is uploaded, confirmed and served', async (mediaType, bytes) => {
    const visitor = await editor()
    const { assetId } = await upload(visitor, mediaType, bytes)

    const asset = await confirmed(visitor, assetId)

    expect(asset).toMatchObject({ id: assetId, mediaType, size: bytes.byteLength })
    expect(await served(asset.url)).toEqual({ mediaType, body: bytes })
  })

  test('confirmation reads the dimensions from the file', async () => {
    const visitor = await editor()
    const { assetId } = await upload(visitor, 'image/png', pngBytes(640, 360))

    expect(await confirmed(visitor, assetId)).toMatchObject({ width: 640, height: 360 })
  })

  test('the media type comes from the file, not from what the browser declared', async () => {
    const visitor = await editor()
    const { assetId } = await upload(visitor, 'image/png', jpegBytes(320, 200))

    expect((await confirmed(visitor, assetId)).mediaType).toBe('image/jpeg')
  })

  test('confirming again returns the same asset', async () => {
    const visitor = await editor()
    const { assetId } = await upload(visitor, 'image/png', pngBytes(10, 20))
    const first = await confirmed(visitor, assetId)

    expect(await confirmed(visitor, assetId)).toMatchObject({
      id: first.id,
      width: 10,
      height: 20,
      size: first.size,
    })
  })

  test('each upload request and confirmation is recorded as activity without signed URLs', async () => {
    const visitor = await editor()
    const session = await visitor.session()
    const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(await session.json())
    const { assetId } = await upload(visitor, 'image/png', pngBytes(10, 20))

    await confirmed(visitor, assetId)
    await confirmed(visitor, assetId)

    const activity = await activityOf(api, user.id)

    expect(activity).not.toContain('http')
    expect(JSON.parse(activity)).toMatchObject({
      data: [
        { operation: 'confirm_content_upload', targetId: assetId },
        { operation: 'confirm_content_upload', targetId: assetId },
        { operation: 'request_content_upload', targetId: assetId },
      ],
    })
  })

  test('concurrent confirmations record one asset', async () => {
    const visitor = await editor()
    const { assetId } = await upload(visitor, 'image/png', pngBytes(10, 20))

    const assets = await Promise.all(Array.from({ length: 3 }, () => confirmed(visitor, assetId)))

    expect(assets.map(({ id, width, height }) => ({ id, width, height }))).toEqual(
      Array.from({ length: 3 }, () => ({ id: assetId, width: 10, height: 20 })),
    )
  })

  test('a second upload to the same address does not replace a confirmed image', async () => {
    const visitor = await editor()
    const original = pngBytes(10, 20)
    const replacement = pngBytes(20, 10)
    const issued = await upload(visitor, 'image/png', original)
    const asset = await confirmed(visitor, issued.assetId)

    await put(issued.uploadUrl, 'image/png', replacement)

    expect((await served(asset.url)).body).toEqual(original)
  })

  test('the upload address accepts only a file of the declared size', async () => {
    const visitor = await editor()
    const bytes = pngBytes(10, 20)
    const issued = await issue(visitor, 'image/png', bytes.byteLength - 1)

    expect((await put(issued.uploadUrl, 'image/png', bytes)).status).toBe(403)
  })
})

describe('rejected uploads', () => {
  test('a file that is not an accepted image is rejected and not recorded', async () => {
    const visitor = await editor()
    const bytes = new TextEncoder().encode('GIF89a\u0001\u0000\u0001\u0000\u0000\u0000\u0000')
    const { assetId } = await upload(visitor, 'image/png', bytes)
    const rejection = { type: 'content_upload_rejected', reason: 'unsupported_type' }

    await expectRefusal(await confirm(visitor, assetId), 422, rejection)
    await expectRefusal(await confirm(visitor, assetId), 422, rejection)
  })

  test('an upload without a file is rejected', async () => {
    const visitor = await editor()
    const { assetId } = await issue(visitor, 'image/png', 100)

    await expectRefusal(await confirm(visitor, assetId), 422, {
      type: 'content_upload_rejected',
      reason: 'missing',
    })
  })

  test.each([
    ['a GIF', 'image/gif', 100],
    ['a PDF', 'application/pdf', 100],
    ['more than 5 MB', 'image/png', maxImageUploadSize + 1],
    ['an empty file', 'image/png', 0],
  ])('no upload address is issued for %s', async (_case, mediaType, size) => {
    await expectRefusal(await requestUpload(await editor(), mediaType, size), 400, {
      type: 'invalid_request',
    })
  })

  test('an unknown upload cannot be confirmed', async () => {
    await expectRefusal(await confirm(await editor(), SecureRandom.uuidV7Unsafe()), 404, {
      type: 'content_upload_not_found',
    })
  })
})

describe('access', () => {
  test.each<[string, UserAccess]>([
    ['a user', noTeamAccess],
    ['staff without the permission', { role: staffRole, permissions: [] }],
    ['a source manager', { role: staffRole, permissions: [sourcesManagePermission] }],
  ])('%s can neither request nor confirm an upload', async (_case, access) => {
    const { assetId } = await upload(await editor(), 'image/png', pngBytes(10, 20))
    const visitor = await account(access)
    const refusal = { type: 'staff_permission_required' }

    await expectRefusal(await requestUpload(visitor, 'image/png', 100), 403, refusal)
    await expectRefusal(await confirm(visitor, assetId), 403, refusal)
  })

  test('a guest is refused', async () => {
    expect((await requestUpload(api.visitor(), 'image/png', 100)).status).toBe(401)
  })

  test('the bucket allows the admin panel to upload from the browser', async () => {
    const issued = await issue(await editor(), 'image/png', 100)

    const preflight = await fetch(issued.uploadUrl, {
      method: 'OPTIONS',
      headers: {
        origin: adminOrigin,
        'access-control-request-method': 'PUT',
        'access-control-request-headers': 'content-type',
      },
    })

    expect(preflight.headers.get('access-control-allow-origin')).toBe(adminOrigin)
    expect(preflight.headers.get('access-control-allow-methods')).toContain('PUT')
  })
})
