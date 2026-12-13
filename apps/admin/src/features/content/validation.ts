import { PageNumber, pageLimitOptions } from '@inzpro/domain/common/pagination'
import {
  OpenWorkItemFilter,
  QuestionDraftVersion,
  QuestionStateFilter,
  maximumQuestionSearchLength,
  maximumVerificationReasoningLength,
  maximumWithdrawalReasonLength,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  QuestionReferenceKind,
  hasDistinctReferences,
  maximumQuestionReferences,
} from '@inzpro/domain/modules/learning-content/question-reference'
import { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

export const catalogueSearchFields = {
  page: Schema.optional(PageNumber),
  pageSize: Schema.optional(Schema.Literals(pageLimitOptions)),
  search: Schema.optional(Schema.String.check(Schema.isMaxLength(maximumQuestionSearchLength))),
  pathId: Schema.optional(QualificationPathId),
  state: Schema.optional(QuestionStateFilter),
  openWorkItems: Schema.optional(OpenWorkItemFilter),
}

export const requiredText = (maximumLength: number, message: string) =>
  Schema.String.check(
    Schema.makeFilter(text => text.trim().length > 0 && text.trim().length <= maximumLength, {
      message,
    }),
  )

export const pathIds = () => Schema.mutable(Schema.Array(QualificationPathId))

export const documentId = () =>
  Schema.String.check(
    Schema.makeFilter(Schema.is(ReferenceDocumentId), {
      message: m['content.documentRequired'](),
    }),
  )

const referenceFields = () => ({
  key: Schema.String,
  documentId: documentId(),
  address: Schema.String,
  page: Schema.String.check(
    Schema.isPattern(/^([1-9][0-9]{0,5})?$/, { message: m['content.pageInvalid']() }),
  ),
  kind: QuestionReferenceKind,
  isCritical: Schema.Boolean,
})

export const draftReferences = () =>
  Schema.mutable(Schema.Array(Schema.Struct(referenceFields()))).check(
    Schema.isMaxLength(maximumQuestionReferences),
    Schema.makeFilter(
      (
        values: ReadonlyArray<{
          readonly documentId: string
          readonly address: string
          readonly page: string
        }>,
      ) =>
        hasDistinctReferences(
          values.map(value => ({
            documentId: value.documentId,
            address: value.address || null,
            page: value.page ? Number(value.page) : null,
          })),
        ),
      { message: m['content.referencesDistinct']() },
    ),
  )

export const pathsForm = () => Schema.Struct({ pathIds: pathIds() })

export const publicationForm = (isFirstPublication: boolean) =>
  Schema.Struct({
    version: QuestionDraftVersion,
    changeKind: isFirstPublication
      ? Schema.String
      : Schema.String.check(
          Schema.makeFilter(Schema.is(RevisionChangeKind), {
            message: m['content.changeKindRequired'](),
          }),
        ),
  })

export const withdrawalForm = () =>
  Schema.Struct({
    reason: requiredText(maximumWithdrawalReasonLength, m['content.withdrawReasonRequired']()),
  })

export const verificationForm = (essentialReferenceCount: number) => {
  const reasoning = () =>
    requiredText(maximumVerificationReasoningLength, m['content.reasoningRequired']())

  return Schema.Struct({
    expertReasoning: essentialReferenceCount === 0 ? reasoning() : Schema.String,
    reasonings: Schema.mutable(Schema.Array(reasoning())),
  })
}

export type DraftReferenceValue = ReturnType<typeof draftReferences>['Type'][number]
