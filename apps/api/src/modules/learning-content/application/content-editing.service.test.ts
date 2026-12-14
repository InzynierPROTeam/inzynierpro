import { richContentNodeFixtures } from '@inzpro/rich-content/fixtures'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Schema } from 'effect'
import { expect, test } from 'vitest'
import { ContentEditingService } from '~api/modules/learning-content/application/content-editing.service.js'
import { UnknownContentAsset } from '~api/modules/learning-content/domain/errors.js'
import { runFixture } from '~api/test/run-fixture.js'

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
