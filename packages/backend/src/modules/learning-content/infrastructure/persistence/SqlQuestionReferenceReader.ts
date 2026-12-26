import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { QuestionReferenceReader } from '../../application/ports/QuestionReferenceReader.js'
import type { CitedQuestionReference } from '../../domain/QuestionReference.js'
import { makeQuestionReferenceReadStatements } from './QuestionReferenceReadStatements.js'

type QuestionReferenceStatements = ReturnType<typeof makeQuestionReferenceReadStatements>

type ReferenceRecord = Effect.Success<
  ReturnType<QuestionReferenceStatements['findReferences']>
>[number]

type ExcerptSectionRecord = Effect.Success<
  ReturnType<QuestionReferenceStatements['findExcerptSections']>
>[number]

const toCitedReference = (
  { position, revisionId, ...reference }: ReferenceRecord,
  excerptSections: ReadonlyArray<ExcerptSectionRecord>,
): CitedQuestionReference => ({
  ...reference,
  siblingOrderedSections: excerptSections.flatMap(
    ({ referencePosition, revisionId: citing, ...section }) =>
      citing === revisionId && referencePosition === position ? [section] : [],
  ),
})

export const layer = Layer.effect(
  QuestionReferenceReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const writtenStatements = makeQuestionReferenceReadStatements(sql, 'writtenRevisionId')
    const oralStatements = makeQuestionReferenceReadStatements(sql, 'oralRevisionId')

    const revisionReferences = Effect.fn(
      'LearningContent.SqlQuestionReferenceReader.revisionReferences',
    )(function* <Id extends QuestionRevisionId | OralRevisionId>(
      statements: QuestionReferenceStatements,
      pathId: QualificationPathId,
      revisionIds: Arr.NonEmptyReadonlyArray<Id>,
    ) {
      const references = yield* statements.findReferences({ pathId, revisionIds })
      const excerptSections = yield* statements.findExcerptSections({ pathId, revisionIds })

      return new Map(
        revisionIds.map(id => [
          id,
          references
            .filter(reference => reference.revisionId === id)
            .map(reference => toCitedReference(reference, excerptSections)),
        ]),
      )
    }, InfrastructureError.wrap('QuestionReferenceReader'))

    return QuestionReferenceReader.of({
      writtenRevisionReferences: Effect.fn(
        'LearningContent.SqlQuestionReferenceReader.writtenRevisionReferences',
      )((pathId, revisionIds) => revisionReferences(writtenStatements, pathId, revisionIds)),
      oralRevisionReferences: Effect.fn(
        'LearningContent.SqlQuestionReferenceReader.oralRevisionReferences',
      )((pathId, revisionIds) => revisionReferences(oralStatements, pathId, revisionIds)),
    })
  }),
)
