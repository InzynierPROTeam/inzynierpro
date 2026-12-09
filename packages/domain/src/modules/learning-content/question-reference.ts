import { Schema } from 'effect'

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

export const excerptUnit = 'unit'
export const excerptOmission = 'omission'

export const referenceExcerptItemKindValues = [excerptUnit, excerptOmission] as const

export const ReferenceExcerptItemKind = Schema.Literals(referenceExcerptItemKindValues)

export type ReferenceExcerptItemKind = typeof ReferenceExcerptItemKind.Type
