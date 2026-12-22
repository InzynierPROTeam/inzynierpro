import { contentEditPermission, sourcesManagePermission } from '@inzpro/domain/common/permission'
import {
  imageMediaTypes,
  pdfMediaType,
} from '@inzpro/domain/modules/learning-content/content-asset'
import { expect, test } from 'vitest'

import { uploadPolicy } from './ContentUploadRules.js'

test('PDF uploads require source management and images require content editing', () => {
  expect(uploadPolicy(pdfMediaType).permission).toBe(sourcesManagePermission)

  for (const mediaType of imageMediaTypes) {
    expect(uploadPolicy(mediaType).permission).toBe(contentEditPermission)
  }
})
