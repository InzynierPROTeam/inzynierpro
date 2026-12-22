import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import { ContentUpload } from '@inzpro/api-contracts/modules/learning-content/responses'
import type { UserAccess } from '@inzpro/domain/common/permission'
import { Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { expect } from 'vitest'

import type { TestApi, TestVisitor } from './api-server.js'
import { setFixtureStaffAccess } from './staff-fixtures.js'

export const signedInAccount = async (api: TestApi, access: UserAccess) => {
  const visitor = api.visitor()
  const email = `content-${SecureRandom.uuidV7Unsafe()}@example.com`

  await visitor.sendCode(email)
  await visitor.signIn(email, api.lastCodeFor(email), 'Anna Nowak')

  const { user } = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await visitor.session()).json(),
  )

  await setFixtureStaffAccess(user.id, access)

  return visitor
}

export const contentAssetsClient = (api: TestApi) => {
  const post = (visitor: TestVisitor, path: string, body?: string) =>
    visitor.jar.fetch(new URL(`/api/v1/admin/content-assets/${path}`, api.baseUrl), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: body ?? null,
    })

  const requestUpload = (visitor: TestVisitor, mediaType: string, size: number) =>
    post(visitor, 'uploads', JSON.stringify({ mediaType, size }))

  const confirm = (visitor: TestVisitor, assetId: string) =>
    post(visitor, `uploads/${assetId}/confirmation`)

  const issue = async (visitor: TestVisitor, mediaType: string, size: number) => {
    const response = await requestUpload(visitor, mediaType, size)

    expect(response.status, await response.clone().text()).toBe(200)

    return Schema.decodeUnknownSync(Schema.toCodecJson(ContentUpload))(await response.json())
  }

  const put = (url: string, mediaType: string, body: Uint8Array<ArrayBuffer>) =>
    fetch(url, { method: 'PUT', headers: { 'content-type': mediaType }, body })

  const upload = async (visitor: TestVisitor, mediaType: string, body: Uint8Array<ArrayBuffer>) => {
    const issued = await issue(visitor, mediaType, body.byteLength)
    const stored = await put(issued.uploadUrl, mediaType, body)

    expect(stored.status, await stored.clone().text()).toBe(200)

    return issued
  }

  return { requestUpload, confirm, issue, put, upload }
}
