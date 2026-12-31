import type {
  DraftReference,
  DraftVerification,
} from '@inzpro/api-contracts/modules/learning-content/requests'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import type { RevisionChangeKind } from '@inzpro/domain/modules/learning-content/question-revision'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect } from 'effect'

import * as Editors from './Editors.js'

type Client = Effect.Success<typeof Editors.editor>['client']

type References = ReadonlyArray<DraftReference>

const asRefusal = Effect.mapError((error: { readonly _tag: string }) => error)

export const writtenDraft = Effect.fnUntraced(function* (
  client: Client,
  documentId: ReferenceDocumentId,
  references: References = [],
  body: string = 'Pytanie pisemne',
) {
  const content = {
    classification: Editors.classificationFor(yield* Editors.defaultPath),
    ...Editors.writtenContent(body),
    references,
  }

  const created = yield* client.WrittenDrafts.CreateWrittenQuestion({
    payload: { documentId, ...content },
  })

  const { questionId } = created

  return {
    ...created,
    save: (version: typeof created.version, saved: References = references) =>
      client.WrittenQuestionEditing.SaveWrittenDraft({
        params: { questionId, revisionId: created.revisionId },
        payload: { version, ...content, references: saved },
      }).pipe(asRefusal),
    verify: (
      version: typeof created.version,
      verification: DraftVerification,
      revisionId: string = created.revisionId,
    ) =>
      client.WrittenQuestionEditing.VerifyWrittenDraft({
        params: { questionId, revisionId: QuestionRevisionId.make(revisionId) },
        payload: { version, verification },
      }).pipe(asRefusal),
    publish: (
      version: typeof created.version,
      changeKind: RevisionChangeKind | null = null,
      revisionId: string = created.revisionId,
    ) =>
      client.WrittenDrafts.PublishWrittenDraft({
        params: { questionId, revisionId: QuestionRevisionId.make(revisionId) },
        payload: { version, changeKind },
      }).pipe(asRefusal),
    open: client.WrittenDrafts.OpenWrittenDraft({ params: { questionId }, query: {} }).pipe(
      asRefusal,
    ),
    revision: (revisionId: string = created.revisionId) =>
      client.WrittenCatalogue.GetWrittenRevision({
        params: { questionId, revisionId: QuestionRevisionId.make(revisionId) },
      }).pipe(asRefusal),
  }
})

export const oralDraft = Effect.fnUntraced(function* (
  client: Client,
  categoryId: OralQuestionCategoryId,
  references: References = [],
  body: string = 'Pytanie ustne',
) {
  const content = {
    classification: Editors.classificationFor(yield* Editors.defaultPath),
    ...Editors.oralContent(body),
    references,
  }

  const created = yield* client.OralDrafts.CreateOralQuestion({
    payload: { categoryId, ...content },
  })

  const { questionId } = created

  return {
    ...created,
    save: (version: typeof created.version, saved: References = references) =>
      client.OralQuestionEditing.SaveOralDraft({
        params: { questionId, revisionId: created.revisionId },
        payload: { version, ...content, references: saved },
      }).pipe(asRefusal),
    verify: (
      version: typeof created.version,
      verification: DraftVerification,
      revisionId: string = created.revisionId,
    ) =>
      client.OralQuestionEditing.VerifyOralDraft({
        params: { questionId, revisionId: OralRevisionId.make(revisionId) },
        payload: { noChecksReason: 'Pytanie opisowe.', version, verification },
      }).pipe(asRefusal),
    publish: (
      version: typeof created.version,
      changeKind: RevisionChangeKind | null = null,
      revisionId: string = created.revisionId,
    ) =>
      client.OralDrafts.PublishOralDraft({
        params: { questionId, revisionId: OralRevisionId.make(revisionId) },
        payload: { version, changeKind },
      }).pipe(asRefusal),
    open: client.OralDrafts.OpenOralDraft({ params: { questionId }, query: {} }).pipe(asRefusal),
    revision: (revisionId: string = created.revisionId) =>
      client.OralCatalogue.GetOralRevision({
        params: { questionId, revisionId: OralRevisionId.make(revisionId) },
      }).pipe(asRefusal),
  }
})
