import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { QualificationDirectory } from '~backend/modules/qualifications/public.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

export const execute = Effect.fn('MockExams.GetManagedExamBlueprintsQuery.execute')(
  function* (input: { readonly actorId: UserId }) {
    const staffAccess = yield* StaffAccess
    const examBlueprintReader = yield* ExamBlueprintReader
    const qualificationDirectory = yield* QualificationDirectory

    yield* staffAccess.require(input.actorId, sourcesManagePermission)

    const paths = yield* qualificationDirectory.paths
    const listed = yield* examBlueprintReader.scopeDocuments(paths.map(path => path.id))
    const byDocument = Map.groupBy(listed, document => document.documentId)

    return {
      blueprints: yield* examBlueprintReader.managed,
      paths,
      documents: [...byDocument]
        .map(([id, rows]) => ({
          id,
          title: rows[0]?.title ?? '',
          pathIds: rows.map(row => row.pathId),
        }))
        .toSorted((first, second) => first.title.localeCompare(second.title, 'pl')),
    }
  },
)
