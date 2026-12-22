import { contentEditPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import {
  imageMediaTypes,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { DateTime, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { expect, test } from 'vitest'
import { jpegBytes, pngBytes } from '~backend/testing/legacy/ImageFixtures.js'

import { uploadPolicy } from './ContentUploadRules.js'
import { isConfirmable, readImageDetails, unconfirmedUploadCutoff } from './ContentUploadRules.js'

const uploadedAt = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')
const upload = { id: ContentAssetId.make(SecureRandom.uuidV7Unsafe()), createdAt: uploadedAt }

test.each([
  [1, { width: 320, height: 200 }],
  [3, { width: 320, height: 200 }],
  [6, { width: 200, height: 320 }],
  [8, { width: 200, height: 320 }],
])('a JPEG with EXIF orientation %i has the dimensions it is shown with', (orientation, shown) => {
  expect(Option.getOrThrow(readImageDetails(jpegBytes(320, 200, orientation)))).toMatchObject(shown)
})

test.each([
  ['no content', new Uint8Array()],
  ['plain text', new TextEncoder().encode('not an image')],
  ['a PDF', new TextEncoder().encode('%PDF-1.7')],
  ['a cut off PNG', pngBytes(10, 20).slice(0, 12)],
  ['a PNG without width', pngBytes(0, 20)],
])('%s is not an image', (_case, bytes) => {
  expect(Option.isNone(readImageDetails(bytes))).toBe(true)
})

test.each([
  ['just before an hour passes', '2026-11-13T12:59:59.999Z', true],
  ['after an hour', '2026-11-13T13:00:00.000Z', false],
])('an upload is confirmable %s: %o', (_case, now, confirmable) => {
  expect(isConfirmable(upload, DateTime.makeUnsafe(now))).toBe(confirmable)
})

test('uploads become stale after 24 hours', () => {
  expect(unconfirmedUploadCutoff(DateTime.makeUnsafe('2026-11-14T12:00:00.000Z'))).toStrictEqual(
    uploadedAt,
  )
})

test('PDF uploads require source management and images require content editing', () => {
  expect(uploadPolicy(pdfMediaType).permission).toBe(sourcesManagePermission)

  for (const mediaType of imageMediaTypes) {
    expect(uploadPolicy(mediaType).permission).toBe(contentEditPermission)
  }
})
