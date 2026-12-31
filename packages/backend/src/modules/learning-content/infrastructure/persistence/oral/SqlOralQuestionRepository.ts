import { type OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { plainText } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralQuestionRepository } from '../../../application/ports/OralQuestionRepository.js'
import { questionDraftReferences } from '../QuestionReferenceWriteStatements.js'
import { makeOralQuestionStatements } from './OralQuestionStatements.js'

export const layer = Layer.effect(
  OralQuestionRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralQuestionStatements(sql)

    const references = questionDraftReferences(sql, 'oralRevisionId')

    const deleteRevision = Effect.fnUntraced(function* (revisionId: OralRevisionId) {
      yield* statements.deleteReferences(revisionId)
      yield* statements.deleteDraftRevision(revisionId)
    })

    return OralQuestionRepository.of({
      lockQuestion: Effect.fn('LearningContent.SqlOralQuestionRepository.lockQuestion')(function* (
        questionId,
      ) {
        yield* statements.lockQuestion(questionId)

        const question = yield* statements.findEditableQuestion(questionId)

        return Option.map(question, row => ({
          id: questionId,
          categoryId: row.categoryId,
          position: row.position,
          currentRevisionId: row.currentRevisionId,
          substantiveRevisionId: row.substantiveRevisionId,
          published: row.published,
          withdrawn: row.withdrawn,
          draft: Option.map(
            Option.all({
              revisionId: Option.fromNullOr(row.draftRevisionId),
              version: Option.fromNullOr(row.draftVersion),
            }),
            draft => ({ ...draft, verified: row.draftVerified }),
          ),
        }))
      }, InfrastructureError.wrap('OralQuestionRepository')),
      publishableContent: Effect.fn('LearningContent.SqlOralQuestionRepository.publishableContent')(
        function* (revisionId) {
          return yield* statements.findPublishableContent(revisionId)
        },
        InfrastructureError.wrap('OralQuestionRepository'),
      ),
      revisionPublication: Effect.fn(
        'LearningContent.SqlOralQuestionRepository.revisionPublication',
      )(function* (questionId, revisionId) {
        return yield* statements.findRevisionPublication({ questionId, revisionId })
      }, InfrastructureError.wrap('OralQuestionRepository')),
      withdrawRevision: Effect.fn('LearningContent.SqlOralQuestionRepository.withdrawRevision')(
        function* (withdrawal) {
          yield* statements.withdrawRevision(withdrawal)
        },
        InfrastructureError.wrap('OralQuestionRepository'),
      ),
      createQuestion: Effect.fn('LearningContent.SqlOralQuestionRepository.createQuestion')(
        function* ({ categoryId, subcategoryId, authorId, content, origin, changeKind }) {
          const { id: questionId } = yield* statements.addQuestion({
            categoryId,
            subcategoryId: subcategoryId ?? null,
          })

          const draft = yield* statements.addDraft({
            questionId,
            body: content.body,
            bodyText: plainText(content.body),
            answer: content.answer,
            classification: Option.fromNullishOr(content.classification),
            expansion: Option.fromNullishOr(content.expansion),

            authorId: Option.some(authorId),
            origin,
            changeKind: Option.some(changeKind),
          })

          yield* references.insertReferences(draft.revisionId, content.references)
          yield* statements.makeCurrentRevision({
            id: questionId,
            currentRevisionId: Option.some(draft.revisionId),
          })

          return { questionId, ...draft }
        },
        InfrastructureError.wrap('OralQuestionRepository'),
      ),
      copyRevisionToDraft: Effect.fn(
        'LearningContent.SqlOralQuestionRepository.copyRevisionToDraft',
      )(function* ({ questionId, sourceRevisionId, authorId, origin }) {
        const draft = yield* statements.copyRevisionToDraft({ sourceRevisionId, authorId, origin })
        yield* statements.copyReferences({ revisionId: draft.revisionId, sourceRevisionId })

        return { questionId, ...draft }
      }, InfrastructureError.wrap('OralQuestionRepository')),
      saveDraft: Effect.fn('LearningContent.SqlOralQuestionRepository.saveDraft')(function* (
        revisionId,
        content,
      ) {
        const { version } = yield* statements.saveDraft({
          replaceExpansion: content.expansion !== undefined,
          replaceClassification: content.classification !== undefined,
          revisionId,
          body: content.body,
          bodyText: plainText(content.body),
          answer: content.answer,
          classification: Option.fromNullishOr(content.classification),
          expansion: Option.fromNullishOr(content.expansion),
        })

        yield* statements.deleteReferences(revisionId)
        yield* references.insertReferences(revisionId, content.references)

        return version
      }, InfrastructureError.wrap('OralQuestionRepository')),
      essentialReferences: Effect.fn(
        'LearningContent.SqlOralQuestionRepository.essentialReferences',
      )(revisionId =>
        references
          .essentialReferences(revisionId)
          .pipe(InfrastructureError.wrap('OralQuestionRepository')),
      ),
      recordReferenceVerification: Effect.fn(
        'LearningContent.SqlOralQuestionRepository.recordReferenceVerification',
      )((revisionId, verification) =>
        references
          .recordReferenceVerification(revisionId, verification)
          .pipe(InfrastructureError.wrap('OralQuestionRepository')),
      ),
      recordVerification: Effect.fn('LearningContent.SqlOralQuestionRepository.recordVerification')(
        function* (revisionId, { verifierId, verifiedAt, expertReasoning, review }) {
          yield* statements.recordVerification({
            revisionId,
            verifiedAt: Option.some(verifiedAt),
            review: Option.some(review),
            reviewedBy: Option.some(verifierId),
            verifiedBy: Option.some(verifierId),
            verificationReasoning: expertReasoning,
          })
        },
        InfrastructureError.wrap('OralQuestionRepository'),
      ),
      publishDraft: Effect.fn('LearningContent.SqlOralQuestionRepository.publishDraft')(function* ({
        questionId,
        revisionId,
        changeKind,
        substantiveRevisionId,
      }) {
        yield* statements.publishDraft({ revisionId, changeKind, substantiveRevisionId })
        yield* statements.makeCurrentRevision({
          id: questionId,
          currentRevisionId: Option.some(revisionId),
        })
      }, InfrastructureError.wrap('OralQuestionRepository')),
      discardDraft: Effect.fn('LearningContent.SqlOralQuestionRepository.discardDraft')(function* (
        revisionId,
      ) {
        yield* deleteRevision(revisionId)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      removeUnpublishedQuestion: Effect.fn(
        'LearningContent.SqlOralQuestionRepository.removeUnpublishedQuestion',
      )(function* (questionId) {
        const draft = yield* statements.findUnpublishedDraft(questionId)

        yield* statements.clearCurrentRevision(questionId)
        yield* statements.deleteAssignments(questionId)
        yield* statements.deleteRegionalLinks(questionId)
        yield* deleteRevision(draft.revisionId)
        yield* statements.deleteQuestion(questionId)
      }, InfrastructureError.wrap('OralQuestionRepository')),
    })
  }),
)
