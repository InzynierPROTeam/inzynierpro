import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'

import { OralQuestionRepository } from '../application/ports/OralQuestionRepository.js'
import * as Editors from './Editors.js'

export const categoryWithDrafts = Effect.fnUntraced(function* (bodies: ReadonlyArray<string>) {
  const oralQuestionRepository = yield* OralQuestionRepository
  const transaction = yield* Transaction
  const { userId: authorId } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* Editors.oralCategoryOn(pathId)

  const drafts = yield* Effect.forEach(bodies, body =>
    transaction.run(
      oralQuestionRepository.createQuestion({
        categoryId,
        authorId,
        content: Editors.oralContent(body),
        origin: 'manual',
        changeKind: 'initial',
      }),
    ),
  )

  return { authorId, pathId, categoryId, drafts }
})
