import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { type CursorPageRequest, mapCursorPage } from '~api/lib/cursor-pagination.js'

import { questionTextLookup } from './reported-questions.service.js'
import { SubmissionsReader } from './submissions.reader.js'

export const getMySubmissions = Effect.fn('Submissions.getMySubmissions')(function* (
  userId: UserId,
  page: CursorPageRequest,
) {
  const submissionsReader = yield* SubmissionsReader
  const submissions = yield* submissionsReader.mySubmissions(userId, page)
  const withQuestionText = yield* questionTextLookup(submissions.data)

  return mapCursorPage(submissions, withQuestionText)
})
