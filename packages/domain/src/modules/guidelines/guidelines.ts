import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const GuidelinesVersionId = Uuid.pipe(Schema.brand('GuidelinesVersionId'))

export type GuidelinesVersionId = typeof GuidelinesVersionId.Type

export const GuidelinesVersionNumber = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('GuidelinesVersionNumber'),
)

export type GuidelinesVersionNumber = typeof GuidelinesVersionNumber.Type

export const maximumGuidelinesChangeNoteLength = 200

export const GuidelinesChangeNote = Schema.String.check(
  Schema.isTrimmed(),
  Schema.isNonEmpty(),
  Schema.isMaxLength(maximumGuidelinesChangeNoteLength),
)

export const generalGuidelines = 'general'

export const writtenQuestionGuidelines = 'written_question'

export const oralQuestionGuidelines = 'oral_question'

export const knowledgeCheckGuidelines = 'knowledge_check'

export const verificationGuidelines = 'verification'

export const imagesGuidelines = 'images'

export const siteArticleGuidelines = 'site_article'

export const faqGuidelines = 'faq'

export const guidelinesKinds = [
  generalGuidelines,
  writtenQuestionGuidelines,
  oralQuestionGuidelines,
  knowledgeCheckGuidelines,
  verificationGuidelines,
  imagesGuidelines,
  siteArticleGuidelines,
  faqGuidelines,
] as const

export const GuidelinesKind = Schema.Literals(guidelinesKinds)

export type GuidelinesKind = typeof GuidelinesKind.Type
