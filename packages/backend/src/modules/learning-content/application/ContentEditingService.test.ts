import { richContentNodeFixtures } from '@inzpro/rich-content/fixtures'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { ContentEditingService } from '~backend/modules/learning-content/application/ContentEditingService.js'
import { UnknownContentAsset } from '~backend/modules/learning-content/domain/Errors.js'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'

test('content with an image of an asset that was never stored is rejected', async () => {
  const content = Schema.decodeSync(RichContent)(richContentNodeFixtures.image)

  await expect(
    runFixture(
      ContentEditingService.use(contentEditingService =>
        contentEditingService.requireStoredAssets(content),
      ),
    ),
  ).rejects.toBeInstanceOf(UnknownContentAsset)
})
