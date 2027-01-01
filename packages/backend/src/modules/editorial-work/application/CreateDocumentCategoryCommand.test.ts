import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as CreateDocumentCategoryCommand from './CreateDocumentCategoryCommand.js'

it.effect('records the document root under the editing grant', () =>
  Effect.gen(function* () {
    const recorder = fix.makeRecorder()

    const root = yield* CreateDocumentCategoryCommand.execute({
      userId: fix.actorId,
      documentId: fix.documentId,
      name: 'Prawo',
    }).pipe(
      Effect.provide(
        Layer.merge(
          recorder.staff(),
          Layer.mock(OralCategoryTree)({
            documentRoot: () => Effect.succeed({ id: fix.categoryId }),
          }),
        ),
      ),
    )

    expect(root.id).toBe(fix.categoryId)
    expect(recorder.entries).toEqual([
      'begin',
      'require content:edit',
      `activity create_oral_category ${fix.categoryId}`,
      'commit',
    ])
  }),
)
