import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'

import * as fix from '../../testing/EditingStubs.js'
import { OralCategoryReader } from '../ports/OralCategoryReader.js'
import { OralCategoryRepository } from '../ports/OralCategoryRepository.js'
import { OralCategoryTree } from './OralCategoryTree.js'

const layer = OralCategoryTree.layer.pipe(
  Layer.provide(
    Layer.mergeAll(
      Layer.mock(OralCategoryReader)({ categories: Effect.succeed([]) }),
      Layer.mock(OralCategoryRepository)({ lock: () => Effect.succeed(false) }),
      Layer.mock(ReferenceDocuments)({ exist: () => Effect.succeed(false) }),
    ),
  ),
)

it.effect('rejects a missing document and a child of a missing root', () =>
  Effect.gen(function* () {
    const oralCategoryTree = yield* OralCategoryTree
    expect((yield* Effect.flip(oralCategoryTree.documentRoot(fix.documentId, 'Prawo')))._tag).toBe(
      'QuestionDocumentNotFound',
    )
    expect((yield* Effect.flip(oralCategoryTree.child(fix.categoryId, 'Pale')))._tag).toBe(
      'OralCategoryNotFound',
    )
  }).pipe(Effect.provide(layer)),
)
