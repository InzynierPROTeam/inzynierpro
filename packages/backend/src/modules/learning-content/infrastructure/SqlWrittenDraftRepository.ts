import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { WrittenDraftRepository } from '~backend/modules/learning-content/application/WrittenDraftRepository.js'
import type { WrittenDraftContent } from '~backend/modules/learning-content/domain/WrittenDraftModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { questionDraftReferences } from './SqlQuestionDraftReferencesRepository.js'
import { makeWrittenDraftStatements } from './WrittenDraftStatements.js'

export const layer = Layer.effect(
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
      pathIdsWithDocument: Effect.fn('WrittenDraftRepository.pathIdsWithDocument')(function* (
        documentId,
      ) {
        const rows = yield* statements.findDocumentPaths(documentId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('WrittenDraftRepository')),
      assignedPathIds: Effect.fn('WrittenDraftRepository.assignedPathIds')(function* (questionId) {
        const rows = yield* statements.findAssignedPaths(questionId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('WrittenDraftRepository')),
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
      essentialReferences: Effect.fn('WrittenDraftRepository.essentialReferences')(revisionId =>
        references
          .essentialReferences(revisionId)
          .pipe(InfrastructureError.wrap('WrittenDraftRepository')),
      ),
      recordReferenceVerification: Effect.fn('WrittenDraftRepository.recordReferenceVerification')(
        (revisionId, verification) =>
          references
            .recordReferenceVerification(revisionId, verification)
            .pipe(InfrastructureError.wrap('WrittenDraftRepository')),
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
      discardDraft: Effect.fn('WrittenDraftRepository.discardDraft')(function* (revisionId) {
        yield* deleteRevision(revisionId)
      }, InfrastructureError.wrap('WrittenDraftRepository')),
      removeUnpublishedQuestion: Effect.fn('WrittenDraftRepository.removeUnpublishedQuestion')(
        function* (questionId) {
          const draft = yield* statements.findUnpublishedDraft(questionId)

          yield* statements.clearCurrentRevision(questionId)
          yield* statements.deleteAssignments(questionId)
          yield* deleteRevision(draft.revisionId)
          yield* statements.deleteQuestion(questionId)
        },
        InfrastructureError.wrap('WrittenDraftRepository'),
      ),
      assignPaths: Effect.fn('WrittenDraftRepository.assignPaths')(function* (
        questionId,
        documentId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.assignPath({ qualificationPathId: pathId, documentId, questionId })
        }
      }, InfrastructureError.wrap('WrittenDraftRepository')),
      unassignPaths: Effect.fn('WrittenDraftRepository.unassignPaths')(function* (
        questionId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.unassignPath({ questionId, pathId })
        }
      }, InfrastructureError.wrap('WrittenDraftRepository')),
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
      }, InfrastructureError.wrap('WrittenDraftRepository')),
    })
  }),
)
