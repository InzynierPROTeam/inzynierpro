import type { KnowledgeCheckDraftRevision } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import type { OralQuestionDetails } from '@inzpro/api-contracts/modules/oral-content/responses'
import {
  type KnowledgeCheckFormat,
  isTrueCorrect,
  knowledgeCheckOptionCounts,
  multipleChoiceFormat,
  singleChoiceFormat,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { publishedQuestionState } from '@inzpro/domain/modules/learning-content/question-draft'
import { RichContent } from '@inzpro/rich-content/rich-content'
import { Match, Schema } from 'effect'
import { blankRichContent } from '~admin/features/content/utils/draft'

type KnowledgeCheckOptionValues = { text: string; isCorrect: boolean }

export type KnowledgeCheckValues = {
  format: KnowledgeCheckFormat
  prompt: string
  trueFalseAnswer: string
  singleChoiceAnswer: string
  options: Array<KnowledgeCheckOptionValues>
  explanation: RichContent
}

const optionSlots = (
  options: ReadonlyArray<KnowledgeCheckOptionValues> = [],
): Array<KnowledgeCheckOptionValues> =>
  Array.from({ length: knowledgeCheckOptionCounts[multipleChoiceFormat] }, (_, index) => ({
    text: options[index]?.text ?? '',
    isCorrect: options[index]?.isCorrect ?? false,
  }))

export const emptyKnowledgeCheck = (): KnowledgeCheckValues => ({
  format: singleChoiceFormat,
  prompt: '',
  trueFalseAnswer: '',
  singleChoiceAnswer: '',
  options: optionSlots(),
  explanation: blankRichContent(),
})

export const toKnowledgeCheckValues = ({
  version,
  format,
  prompt,
  options,
  explanation,
}: KnowledgeCheckDraftRevision) => ({
  version,
  format,
  prompt,
  trueFalseAnswer: format === trueFalseFormat ? String(isTrueCorrect(options)) : '',
  singleChoiceAnswer:
    format === singleChoiceFormat ? String(options.findIndex(option => option.isCorrect)) : '',
  options: optionSlots(
    format === trueFalseFormat
      ? []
      : options.map(({ text, isCorrect }) => ({
          text,
          isCorrect: format === multipleChoiceFormat && isCorrect,
        })),
  ),
  explanation: Schema.decodeUnknownSync(RichContent)(explanation.content),
})

export const toKnowledgeCheckContent = ({
  format,
  prompt,
  trueFalseAnswer,
  singleChoiceAnswer,
  options,
  explanation,
}: KnowledgeCheckValues) => {
  const shared = { prompt: prompt.trim(), explanation }

  const choices = options
    .slice(0, knowledgeCheckOptionCounts[format])
    .map(({ text, isCorrect }) => ({ text: text.trim(), isCorrect }))

  return Match.value(format).pipe(
    Match.when(trueFalseFormat, format => ({
      ...shared,
      format,
      correctAnswer: trueFalseAnswer === String(true),
    })),
    Match.when(singleChoiceFormat, format => ({
      ...shared,
      format,
      options: choices.map(({ text }, index) => ({
        text,
        isCorrect: String(index) === singleChoiceAnswer,
      })),
    })),
    Match.when(multipleChoiceFormat, format => ({ ...shared, format, options: choices })),
    Match.exhaustive,
  )
}

export const offeredRevisionOf = ({ publishedRevisionId, state }: OralQuestionDetails) =>
  state === publishedQuestionState ? publishedRevisionId : null
