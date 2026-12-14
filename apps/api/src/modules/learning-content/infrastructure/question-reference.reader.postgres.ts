import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { directBasisReference } from '@inzpro/domain/modules/learning-content/question-reference'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toLearningContentReadError } from '~api/modules/learning-content/application/errors.js'
import { QuestionReferenceReader } from '~api/modules/learning-content/application/question-reference.reader.js'
import type { QuestionReference } from '~api/modules/learning-content/domain/question-reference.model.js'
import { referenceExcerpt } from '~api/modules/learning-content/domain/reference-excerpt.rules.js'

import { makeQuestionReferenceStatements } from './question-reference.statements.postgres.js'

type QuestionReferenceStatements = ReturnType<typeof makeQuestionReferenceStatements>

type ReferenceRecord = Effect.Success<
  ReturnType<QuestionReferenceStatements['findReferences']>
>[number]

type ExcerptSectionRecord = Effect.Success<
  ReturnType<QuestionReferenceStatements['findExcerptSections']>
>[number]

const toQuestionReference = (
  { position, ...reference }: ReferenceRecord,
  excerptSections: ReadonlyArray<ExcerptSectionRecord>,
): QuestionReference => ({
  ...reference,
  excerpt: Option.flatMap(reference.address, address =>
    reference.kind === directBasisReference && reference.isLinked
      ? Option.some(
          referenceExcerpt(
            address,
            excerptSections.flatMap(({ referencePosition, ...section }) =>
              referencePosition === position ? [section] : [],
            ),
          ),
        )
      : Option.none(),
  ),
})

export const QuestionReferenceReaderLive = Layer.effect(
  QuestionReferenceReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const writtenStatements = makeQuestionReferenceStatements(sql, 'writtenRevisionId')
    const oralStatements = makeQuestionReferenceStatements(sql, 'oralRevisionId')

    const revisionReferences = Effect.fn('QuestionReferenceReader.revisionReferences')(function* (
      statements: QuestionReferenceStatements,
      pathId: QualificationPathId,
      revisionId: QuestionRevisionId | OralRevisionId,
    ) {
      const references = yield* statements.findReferences({ pathId, revisionId })
      const excerptSections = yield* statements.findExcerptSections({ pathId, revisionId })

      return references.map(reference => toQuestionReference(reference, excerptSections))
    }, toLearningContentReadError)

    return QuestionReferenceReader.of({
      writtenRevisionReferences: Effect.fn('QuestionReferenceReader.writtenRevisionReferences')(
        (pathId, revisionId) => revisionReferences(writtenStatements, pathId, revisionId),
      ),
      oralRevisionReferences: Effect.fn('QuestionReferenceReader.oralRevisionReferences')(
        (pathId, revisionId) => revisionReferences(oralStatements, pathId, revisionId),
      ),
    })
  }),
)
