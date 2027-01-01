import { KnowledgeCheckContent } from '@inzpro/api-contracts/modules/knowledge-check-content/requests'
import { OralDraftContent } from '@inzpro/api-contracts/modules/oral-content/requests'
import { WrittenDraftContent } from '@inzpro/api-contracts/modules/written-content/requests'
import {
  type KnowledgeCheckFormat,
  trueFalseCheckOptions,
  trueFalseFormat,
} from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { fromMarkdown } from '@inzpro/rich-content/from-markdown'
import { Effect, Option, Schema } from 'effect'
import {
  WrittenClassification,
  OralClassification,
} from '~backend/modules/learning-content/public.js'

import type { ReferenceInput } from './ContentProposalToolkit.js'

const toReference = ({ address, page, ...reference }: ReferenceInput) => ({
  ...reference,
  address: address ?? null,
  page: page ?? null,
})

const validated = <A, I, V>(schema: Schema.Codec<A, I>, value: V) =>
  Schema.decodeUnknownEffect(Schema.toType(schema))(value)

const toDraftReferences = (references: ReadonlyArray<ReferenceInput>) => references.map(toReference)

type Written = {
  readonly classification?: WrittenClassification | null
  readonly body: string
  readonly answers: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>
  readonly explanation: string
  readonly references: ReadonlyArray<ReferenceInput>
}

export const toWrittenContent = Effect.fnUntraced(function* (input: Written) {
  const content = yield* validated(WrittenDraftContent, {
    body: input.body,
    answers: input.answers,
    explanation: yield* fromMarkdown(input.explanation),
    references: toDraftReferences(input.references),
  })

  return {
    ...content,
    classification: input.classification,
    references: content.references.map(reference => ({
      ...reference,
      address: Option.fromNullOr(reference.address),
      page: Option.fromNullOr(reference.page),
    })),
  }
})

type Oral = {
  readonly classification?: WrittenClassification | null
  readonly expansion?: string | null
  readonly body: string
  readonly answer: string
  readonly references: ReadonlyArray<ReferenceInput>
}

export const toOralContent = Effect.fnUntraced(function* (input: Oral) {
  const content = yield* validated(OralDraftContent, {
    ...(input.expansion !== undefined && {
      expansion: input.expansion === null ? null : yield* fromMarkdown(input.expansion),
    }),
    body: yield* fromMarkdown(input.body),
    answer: yield* fromMarkdown(input.answer),
    references: toDraftReferences(input.references),
  })

  return {
    ...content,
    classification: input.classification
      ? yield* Schema.decodeUnknownEffect(Schema.toType(OralClassification))(input.classification)
      : input.classification,
    references: content.references.map(reference => ({
      ...reference,
      address: Option.fromNullOr(reference.address),
      page: Option.fromNullOr(reference.page),
    })),
  }
})

type Check = {
  readonly format: KnowledgeCheckFormat
  readonly prompt: string
  readonly explanation: string
  readonly correctAnswer?: boolean
  readonly options?: ReadonlyArray<{ readonly text: string; readonly isCorrect: boolean }>
}

export const toCheckContent = Effect.fnUntraced(function* (input: Check) {
  const content = yield* validated(KnowledgeCheckContent, {
    format: input.format,
    prompt: input.prompt,
    explanation: yield* fromMarkdown(input.explanation),
    ...(input.format === trueFalseFormat
      ? { correctAnswer: input.correctAnswer }
      : { options: input.options }),
  })

  return {
    format: content.format,
    prompt: content.prompt,
    explanation: content.explanation,
    options:
      content.format === trueFalseFormat
        ? trueFalseCheckOptions(content.correctAnswer)
        : content.options,
  }
})
