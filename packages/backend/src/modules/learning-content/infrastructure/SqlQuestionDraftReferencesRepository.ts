import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import type { SqlClient } from 'effect/sql'

import type { DraftReference, ReferenceVerification } from '../domain/question-draft.model.js'
import { makeQuestionDraftReferenceStatements } from './question-draft-references.statements.postgres.js'

export const questionDraftReferences = (
  sql: SqlClient.SqlClient,
  revisionColumn: 'writtenRevisionId' | 'oralRevisionId',
) => {
  const statements = makeQuestionDraftReferenceStatements(sql, revisionColumn)

  type RevisionId = QuestionRevisionId | OralRevisionId

  const insertReferences = Effect.fnUntraced(function* (
    revisionId: RevisionId,
    references: ReadonlyArray<DraftReference>,
  ) {
    for (const [index, reference] of references.entries()) {
      yield* statements.addReference({
        revisionId,
        position: QuestionReferencePosition.make(index + 1),
        documentId: reference.documentId,
        address: reference.address,
        pdfPage: reference.page,
        kind: reference.kind,
        isCritical: reference.isCritical,
      })
    }
  })

  return {
    insertReferences,
    essentialReferences: Effect.fn('QuestionDraftReferences.essentialReferences')(function* (
      revisionId: RevisionId,
    ) {
      const rows = yield* statements.findEssential(revisionId)

      return rows.map(({ currentEditionId, ...row }) => ({
        ...row,
        currentEditionId: Option.fromNullOr(currentEditionId),
      }))
    }),
    recordReferenceVerification: Effect.fn('QuestionDraftReferences.recordReferenceVerification')(
      function* (
        revisionId: RevisionId,
        { position, editionId, reasoning }: ReferenceVerification,
      ) {
        yield* statements.recordVerification({
          revisionId,
          position,
          verifiedEditionId: Option.some(editionId),
          verificationReasoning: Option.some(reasoning),
        })
      },
    ),
  }
}
