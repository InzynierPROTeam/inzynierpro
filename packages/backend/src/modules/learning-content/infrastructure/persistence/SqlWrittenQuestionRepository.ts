import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Array, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { SearchIndex } from '~backend/modules/search/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WrittenQuestionRepository } from '../../application/ports/WrittenQuestionRepository.js'
import type { WrittenDraftContent } from '../../domain/QuestionDraft.js'
import { questionDraftReferences } from './QuestionReferenceWriteStatements.js'
import { makeWrittenQuestionStatements } from './WrittenQuestionStatements.js'

export const layer = Layer.effect(
  WrittenQuestionRepository,
  Effect.gen(function* () {
    const searchIndex = yield* SearchIndex
    const sql = yield* SqlClient.SqlClient
    const statements = makeWrittenQuestionStatements(sql)

    const insertAnswers = Effect.fnUntraced(function* (
      revisionId: QuestionRevisionId,
      answers: WrittenDraftContent['answers'],
    ) {
      for (const answer of answers) {
        yield* statements.addAnswer({
          questionRevisionId: revisionId,
          text: answer.text,
          isCorrect: answer.isCorrect,
        })
      }
    })

    const references = questionDraftReferences(sql, 'writtenRevisionId')

    const deleteRevision = Effect.fnUntraced(function* (revisionId: QuestionRevisionId) {
      yield* statements.deleteReferences(revisionId)
      yield* statements.deleteDraftRevision(revisionId)
      yield* searchIndex.discard(revisionId)
    })

    return WrittenQuestionRepository.of({
      lockQuestion: Effect.fn('LearningContent.SqlWrittenQuestionRepository.lockQuestion')(
        function* (questionId) {
          yield* statements.lockQuestion(questionId)

          const question = yield* statements.findEditableQuestion(questionId)

          return Option.map(question, row => ({
            id: questionId,
            documentId: row.documentId,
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
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      publishableContent: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.publishableContent',
      )(function* (revisionId) {
        return yield* statements.findPublishableContent(revisionId)
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      revisionPublication: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.revisionPublication',
      )(function* (questionId, revisionId) {
        return yield* statements.findRevisionPublication({ questionId, revisionId })
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      pathIdsWithDocument: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.pathIdsWithDocument',
      )(function* (documentId) {
        const rows = yield* statements.findDocumentPaths(documentId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      assignedPathIds: Effect.fn('LearningContent.SqlWrittenQuestionRepository.assignedPathIds')(
        function* (questionId) {
          const rows = yield* statements.findAssignedPaths(questionId)

          return rows.map(row => row.pathId)
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      createQuestion: Effect.fn('LearningContent.SqlWrittenQuestionRepository.createQuestion')(
        function* ({ documentId, authorId, content, origin, changeKind }) {
          const { id: questionId } = yield* statements.addQuestion({ documentId })

          const draft = yield* statements.addDraft({
            questionId,
            body: content.body,
            explanation: content.explanation,
            authorId: Option.some(authorId),
            origin,
            changeKind: Option.some(changeKind),
          })

          yield* insertAnswers(draft.revisionId, content.answers)
          yield* references.insertReferences(draft.revisionId, content.references)
          yield* statements.makeCurrentRevision({
            id: questionId,
            currentRevisionId: Option.some(draft.revisionId),
          })

          yield* searchIndex.written(questionId)

          return { questionId, ...draft }
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      copyRevisionToDraft: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.copyRevisionToDraft',
      )(function* ({ questionId, sourceRevisionId, authorId, origin }) {
        const draft = yield* statements.copyRevisionToDraft({
          sourceRevisionId,
          authorId,
          origin,
        })

        yield* statements.copyAnswers({ revisionId: draft.revisionId, sourceRevisionId })
        yield* statements.copyReferences({ revisionId: draft.revisionId, sourceRevisionId })

        yield* searchIndex.written(questionId)

        return { questionId, ...draft }
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      saveDraft: Effect.fn('LearningContent.SqlWrittenQuestionRepository.saveDraft')(function* (
        revisionId,
        content,
      ) {
        const { version } = yield* statements.saveDraft({
          revisionId,
          body: content.body,
          explanation: content.explanation,
        })

        yield* statements.deleteAnswers(revisionId)
        yield* insertAnswers(revisionId, content.answers)
        yield* statements.deleteReferences(revisionId)
        yield* references.insertReferences(revisionId, content.references)

        yield* searchIndex.writtenRevision(revisionId)

        return version
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      essentialReferences: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.essentialReferences',
      )(revisionId =>
        references
          .essentialReferences(revisionId)
          .pipe(InfrastructureError.wrap('WrittenQuestionRepository')),
      ),
      recordReferenceVerification: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.recordReferenceVerification',
      )((revisionId, verification) =>
        references
          .recordReferenceVerification(revisionId, verification)
          .pipe(InfrastructureError.wrap('WrittenQuestionRepository')),
      ),
      recordVerification: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.recordVerification',
      )(function* (revisionId, { verifierId, verifiedAt, expertReasoning }) {
        yield* statements.recordVerification({
          revisionId,
          verifiedAt: Option.some(verifiedAt),
          verifiedBy: Option.some(verifierId),
          verificationReasoning: expertReasoning,
        })
        yield* searchIndex.writtenRevision(revisionId)
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      publishDraft: Effect.fn('LearningContent.SqlWrittenQuestionRepository.publishDraft')(
        function* ({ questionId, revisionId, changeKind, substantiveRevisionId }) {
          yield* statements.publishDraft({ revisionId, changeKind, substantiveRevisionId })
          yield* statements.makeCurrentRevision({
            id: questionId,
            currentRevisionId: Option.some(revisionId),
          })
          yield* searchIndex.written(questionId)
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      discardDraft: Effect.fn('LearningContent.SqlWrittenQuestionRepository.discardDraft')(
        function* (revisionId) {
          yield* deleteRevision(revisionId)
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      removeUnpublishedQuestion: Effect.fn(
        'LearningContent.SqlWrittenQuestionRepository.removeUnpublishedQuestion',
      )(function* (questionId) {
        const draft = yield* statements.findUnpublishedDraft(questionId)

        yield* statements.clearCurrentRevision(questionId)
        yield* statements.deleteAssignments(questionId)
        yield* deleteRevision(draft.revisionId)
        yield* statements.deleteQuestion(questionId)
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      withdrawRevision: Effect.fn('LearningContent.SqlWrittenQuestionRepository.withdrawRevision')(
        function* (withdrawal) {
          yield* statements.withdrawRevision(withdrawal)
          yield* searchIndex.writtenRevision(withdrawal.revisionId)
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      assignPaths: Effect.fn('LearningContent.SqlWrittenQuestionRepository.assignPaths')(function* (
        questionId,
        documentId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.assignPath({ qualificationPathId: pathId, documentId, questionId })
        }
      }, InfrastructureError.wrap('WrittenQuestionRepository')),
      assignDocuments: Effect.fn('LearningContent.SqlWrittenQuestionRepository.assignDocuments')(
        function* (pathId, documentIds) {
          if (!Array.isReadonlyArrayNonEmpty(documentIds)) {
            return []
          }

          const rows = yield* statements.assignDocument({ pathId, documentIds })

          return rows.map(row => row.questionId)
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      unassignPaths: Effect.fn('LearningContent.SqlWrittenQuestionRepository.unassignPaths')(
        function* (questionId, pathIds) {
          for (const pathId of pathIds) {
            yield* statements.unassignPath({ questionId, pathId })
          }
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
      addPathChanges: Effect.fn('LearningContent.SqlWrittenQuestionRepository.addPathChanges')(
        function* ({ questionId, actorId, changedAt, changes }) {
          for (const { pathId, change } of changes) {
            yield* statements.addPathChange({
              questionId,
              qualificationPathId: pathId,
              actorId: Option.some(actorId),
              change,
              changedAt,
            })
          }
        },
        InfrastructureError.wrap('WrittenQuestionRepository'),
      ),
    })
  }),
)
