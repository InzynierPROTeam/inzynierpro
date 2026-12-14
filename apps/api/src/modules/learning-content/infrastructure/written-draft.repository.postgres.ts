import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { toLearningContentWriteError } from '~api/modules/learning-content/application/errors.js'
import { WrittenDraftRepository } from '~api/modules/learning-content/application/written-draft.repository.js'
import type { WrittenDraftContent } from '~api/modules/learning-content/domain/written-draft.model.js'

import { questionDraftReferences } from './question-draft-references.repository.postgres.js'
import { makeWrittenDraftStatements } from './written-draft.statements.postgres.js'

export const WrittenDraftRepositoryLive = Layer.effect(
  WrittenDraftRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeWrittenDraftStatements(sql)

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
    })

    return WrittenDraftRepository.of({
      lockQuestion: Effect.fn('WrittenDraftRepository.lockQuestion')(function* (questionId) {
        yield* statements.lockQuestion(questionId)

        const question = yield* statements.findEditableQuestion(questionId)

        return Option.map(question, row => ({
          id: questionId,
          documentId: row.documentId,
          currentRevisionId: row.currentRevisionId,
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
      }, toLearningContentWriteError),
      pathIdsWithDocument: Effect.fn('WrittenDraftRepository.pathIdsWithDocument')(function* (
        documentId,
      ) {
        const rows = yield* statements.findDocumentPaths(documentId)

        return rows.map(row => row.pathId)
      }, toLearningContentWriteError),
      assignedPathIds: Effect.fn('WrittenDraftRepository.assignedPathIds')(function* (questionId) {
        const rows = yield* statements.findAssignedPaths(questionId)

        return rows.map(row => row.pathId)
      }, toLearningContentWriteError),
      createQuestion: Effect.fn('WrittenDraftRepository.createQuestion')(function* ({
        documentId,
        authorId,
        content,
        origin,
        changeKind,
      }) {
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

        return { questionId, ...draft }
      }, toLearningContentWriteError),
      copyRevisionToDraft: Effect.fn('WrittenDraftRepository.copyRevisionToDraft')(function* ({
        questionId,
        sourceRevisionId,
        authorId,
        origin,
      }) {
        const draft = yield* statements.copyRevisionToDraft({ sourceRevisionId, authorId, origin })

        yield* statements.copyAnswers({ revisionId: draft.revisionId, sourceRevisionId })
        yield* statements.copyReferences({ revisionId: draft.revisionId, sourceRevisionId })

        return { questionId, ...draft }
      }, toLearningContentWriteError),
      saveDraft: Effect.fn('WrittenDraftRepository.saveDraft')(function* (revisionId, content) {
        const { version } = yield* statements.saveDraft({
          revisionId,
          body: content.body,
          explanation: content.explanation,
        })

        yield* statements.deleteAnswers(revisionId)
        yield* insertAnswers(revisionId, content.answers)
        yield* statements.deleteReferences(revisionId)
        yield* references.insertReferences(revisionId, content.references)

        return version
      }, toLearningContentWriteError),
      essentialReferences: Effect.fn('WrittenDraftRepository.essentialReferences')(revisionId =>
        references.essentialReferences(revisionId).pipe(toLearningContentWriteError),
      ),
      recordReferenceVerification: Effect.fn('WrittenDraftRepository.recordReferenceVerification')(
        (revisionId, verification) =>
          references
            .recordReferenceVerification(revisionId, verification)
            .pipe(toLearningContentWriteError),
      ),
      recordVerification: Effect.fn('WrittenDraftRepository.recordVerification')(function* (
        revisionId,
        { verifierId, verifiedAt, expertReasoning },
      ) {
        yield* statements.recordVerification({
          revisionId,
          verifiedAt: Option.some(verifiedAt),
          verifiedBy: Option.some(verifierId),
          verificationReasoning: expertReasoning,
        })
      }, toLearningContentWriteError),
      publishDraft: Effect.fn('WrittenDraftRepository.publishDraft')(function* ({
        questionId,
        revisionId,
        changeKind,
      }) {
        yield* statements.publishDraft({ revisionId, changeKind })
        yield* statements.makeCurrentRevision({
          id: questionId,
          currentRevisionId: Option.some(revisionId),
        })
      }, toLearningContentWriteError),
      discardDraft: Effect.fn('WrittenDraftRepository.discardDraft')(function* (revisionId) {
        yield* deleteRevision(revisionId)
      }, toLearningContentWriteError),
      removeUnpublishedQuestion: Effect.fn('WrittenDraftRepository.removeUnpublishedQuestion')(
        function* (questionId) {
          const draft = yield* statements.findUnpublishedDraft(questionId)

          yield* statements.clearCurrentRevision(questionId)
          yield* statements.deleteAssignments(questionId)
          yield* deleteRevision(draft.revisionId)
          yield* statements.deleteQuestion(questionId)
        },
        toLearningContentWriteError,
      ),
      assignPaths: Effect.fn('WrittenDraftRepository.assignPaths')(function* (
        questionId,
        documentId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.assignPath({ qualificationPathId: pathId, documentId, questionId })
        }
      }, toLearningContentWriteError),
      unassignPaths: Effect.fn('WrittenDraftRepository.unassignPaths')(function* (
        questionId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.unassignPath({ questionId, pathId })
        }
      }, toLearningContentWriteError),
      recordPathChanges: Effect.fn('WrittenDraftRepository.recordPathChanges')(function* ({
        questionId,
        actorId,
        changedAt,
        changes,
      }) {
        for (const { pathId, change } of changes) {
          yield* statements.addPathChange({
            questionId,
            qualificationPathId: pathId,
            actorId: Option.some(actorId),
            change,
            changedAt,
          })
        }
      }, toLearningContentWriteError),
    })
  }),
)
