import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { OralCategoryReader } from '../ports/OralCategoryReader.js'

export const execute = Effect.fn('LearningContent.GetManagedOralCategoriesQuery.execute')(
  function* (input: { readonly actorId: UserId }) {
    const staffAccess = yield* StaffAccess

    yield* staffAccess.require(input.actorId, sourcesManagePermission)

    return yield* Effect.all(
      {
        categories: OralCategoryReader.use(reader => reader.categories),
        paths: QualificationDirectory.use(directory => directory.paths),
      },
      { concurrency: 'unbounded' },
    )
  },
)
