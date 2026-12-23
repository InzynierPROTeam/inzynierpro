import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { type Array as Arr, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { QuestionReferenceReader } from '~backend/modules/learning-content/application/QuestionReferenceReader.js'
import type { CitedQuestionReference } from '~backend/modules/learning-content/domain/QuestionReferenceModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeQuestionReferenceStatements } from './QuestionReferenceStatements.js'

type QuestionReferenceStatements = ReturnType<typeof makeQuestionReferenceStatements>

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
    const writtenStatements = makeQuestionReferenceStatements(sql, 'writtenRevisionId')
    const oralStatements = makeQuestionReferenceStatements(sql, 'oralRevisionId')

    const revisionReferences = Effect.fn('QuestionReferenceReader.revisionReferences')(function* <
      Id extends QuestionRevisionId | OralRevisionId,
    >(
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
      writtenRevisionReferences: Effect.fn('QuestionReferenceReader.writtenRevisionReferences')(
        (pathId, revisionIds) => revisionReferences(writtenStatements, pathId, revisionIds),
      ),
      oralRevisionReferences: Effect.fn('QuestionReferenceReader.oralRevisionReferences')(
        (pathId, revisionIds) => revisionReferences(oralStatements, pathId, revisionIds),
      ),
    })
  }),
)
