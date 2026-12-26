import { Schema } from 'effect'

export const maximumQuestionReferences = 20

export const QuestionReferencePosition = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('QuestionReferencePosition'),
)

export type QuestionReferencePosition = typeof QuestionReferencePosition.Type

export const hasDistinctReferences = (
  references: ReadonlyArray<{
    readonly documentId: string
    readonly address: string | null
    readonly page: number | null
  }>,
) =>
  new Set(references.map(({ documentId, address, page }) => `${documentId}:${address}:${page}`))
    .size === references.length

export const directBasisReference = 'direct_basis'
export const aidReference = 'aid'
export const topicReference = 'topic'

export const questionReferenceKindValues = [
  directBasisReference,
  aidReference,
  topicReference,
] as const

export const QuestionReferenceKind = Schema.Literals(questionReferenceKindValues)

export type QuestionReferenceKind = typeof QuestionReferenceKind.Type

export const canBeEssential = (kind: QuestionReferenceKind) => kind !== topicReference

export const excerptUnit = 'unit'
export const excerptOmission = 'omission'

export const referenceExcerptItemKindValues = [excerptUnit, excerptOmission] as const

export const ReferenceExcerptItemKind = Schema.Literals(referenceExcerptItemKindValues)

export type ReferenceExcerptItemKind = typeof ReferenceExcerptItemKind.Type
