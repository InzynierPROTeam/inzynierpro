import {
  hasValidKnowledgeCheckOptions,
  type KnowledgeCheckFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { type AnyRichContent, hasRichContent, RichContent } from '@inzpro/rich-content/rich-content'
import { Option, Schema } from 'effect'

const isPublishable = (content: AnyRichContent) =>
  Schema.is(RichContent)(content) && hasRichContent(content)

export const isPublishableWrittenContent = (content: { readonly explanation: AnyRichContent }) =>
  isPublishable(content.explanation)

export const isPublishableOralContent = (content: {
  readonly body: AnyRichContent
  readonly answer: AnyRichContent
  readonly expansion?: Option.Option<AnyRichContent>
}) =>
  isPublishable(content.body) &&
  isPublishable(content.answer) &&
  (!content.expansion || Option.isNone(content.expansion) || isPublishable(content.expansion.value))

export const isPublishableCheckContent = (content: {
  readonly format: KnowledgeCheckFormat
  readonly options: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>
  readonly explanation: AnyRichContent
}) =>
  hasValidKnowledgeCheckOptions(content.format, content.options) &&
  isPublishable(content.explanation)
