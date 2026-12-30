import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { OralCategoryTree } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'

import * as ProposeCategoryCommand from './ProposeCategoryCommand.js'
import { ProposalWork } from './work-items/ProposalWork.js'

it.effect('refuses an unknown parent before opening a task', () =>
  Effect.gen(function* () {
    const recorder = fix.makeRecorder()

    const error = yield* ProposeCategoryCommand.execute({
      actorId: fix.actorId,
      input: { name: 'Pale', description: null, categoryId: fix.categoryId },
    }).pipe(
      Effect.flip,
      Effect.provide(
        Layer.mergeAll(
          recorder.staff(),
          Layer.mock(OralCategoryTree)({ categories: Effect.succeed([]) }),
          Layer.mock(QualificationDirectory)({}),
          Layer.mock(ProposalWork)({}),
        ),
      ),
    )

    expect(error._tag).toBe('WorkChangeRefused')
    expect(recorder.entries).toEqual(['begin', 'require content:edit', 'rollback'])
  }),
)
