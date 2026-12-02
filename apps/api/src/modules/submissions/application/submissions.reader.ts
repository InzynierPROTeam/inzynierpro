import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { CursorPage, CursorPageRequest, InvalidCursor } from '~api/lib/cursor-pagination.js'
import type { QuestionReport } from '~api/modules/submissions/domain/question-report.model.js'

import type { SubmissionsReadError } from './errors.js'

export class SubmissionsReader extends Context.Service<
  SubmissionsReader,
  {
    readonly mySubmissions: (
      userId: UserId,
      page: CursorPageRequest,
    ) => Effect.Effect<CursorPage<QuestionReport>, SubmissionsReadError | InvalidCursor>
  }
>()('api/modules/submissions/SubmissionsReader') {}
