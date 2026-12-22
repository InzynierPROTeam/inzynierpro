import { type OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { OralDraftRepository } from '~backend/modules/learning-content/application/OralDraftRepository.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeOralDraftStatements } from './OralDraftStatements.js'
import { questionDraftReferences } from './SqlQuestionDraftReferencesRepository.js'

export const layer = Layer.effect(
  OralDraftRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeOralDraftStatements(sql)

    const references = questionDraftReferences(sql, 'oralRevisionId')

    const deleteRevision = Effect.fnUntraced(function* (revisionId: OralRevisionId) {
      yield* statements.deleteReferences(revisionId)
      yield* statements.deleteDraftRevision(revisionId)
    })

    return OralDraftRepository.of({
      lockQuestion: Effect.fn('OralDraftRepository.lockQuestion')(function* (questionId) {
        yield* statements.lockQuestion(questionId)

        const question = yield* statements.findEditableQuestion(questionId)

        return Option.map(question, row => ({
          id: questionId,
          categoryId: row.categoryId,
          position: row.position,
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
      }, InfrastructureError.wrap('OralDraftRepository')),
      lockQuestionCategory: Effect.fn('OralDraftRepository.lockQuestionCategory')(function* (
        questionId,
      ) {
        return Option.isSome(yield* statements.lockQuestionCategory(questionId))
      }, InfrastructureError.wrap('OralDraftRepository')),
      publishableContent: Effect.fn('OralDraftRepository.publishableContent')(function* (
        revisionId,
      ) {
        return yield* statements.findPublishableContent(revisionId)
      }, InfrastructureError.wrap('OralDraftRepository')),
      isWithdrawableRevision: Effect.fn('OralDraftRepository.isWithdrawableRevision')(function* (
        questionId,
        revisionId,
      ) {
        return Option.isSome(yield* statements.findWithdrawableRevision({ questionId, revisionId }))
      }, InfrastructureError.wrap('OralDraftRepository')),
      lockCategory: Effect.fn('OralDraftRepository.lockCategory')(function* (categoryId) {
        return Option.isSome(yield* statements.lockCategory(categoryId))
      }, InfrastructureError.wrap('OralDraftRepository')),
      pathIdsWithCategory: Effect.fn('OralDraftRepository.pathIdsWithCategory')(function* (
        categoryId,
      ) {
        const rows = yield* statements.findCategoryPaths(categoryId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('OralDraftRepository')),
      assignedPathIds: Effect.fn('OralDraftRepository.assignedPathIds')(function* (questionId) {
        const rows = yield* statements.findAssignedPaths(questionId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('OralDraftRepository')),
      createQuestion: Effect.fn('OralDraftRepository.createQuestion')(function* ({
        categoryId,
        authorId,
        content,
        origin,
        changeKind,
      }) {
        const { id: questionId } = yield* statements.addQuestion(categoryId)

        const draft = yield* statements.addDraft({
          questionId,
          body: content.body,
          answer: content.answer,
          authorId: Option.some(authorId),
          origin,
          changeKind,
        })

        yield* references.insertReferences(draft.revisionId, content.references)
        yield* statements.makeCurrentRevision({
          id: questionId,
          currentRevisionId: Option.some(draft.revisionId),
        })

        return { questionId, ...draft }
      }, InfrastructureError.wrap('OralDraftRepository')),
      copyRevisionToDraft: Effect.fn('OralDraftRepository.copyRevisionToDraft')(function* ({
        questionId,
        sourceRevisionId,
        authorId,
        origin,
        changeKind,
      }) {
        const draft = yield* statements.copyRevisionToDraft({
          sourceRevisionId,
          authorId,
          origin,
          changeKind,
        })

        yield* statements.copyReferences({ revisionId: draft.revisionId, sourceRevisionId })

        return { questionId, ...draft }
      }, InfrastructureError.wrap('OralDraftRepository')),
      saveDraft: Effect.fn('OralDraftRepository.saveDraft')(function* (revisionId, content) {
        const { version } = yield* statements.saveDraft({
          revisionId,
          body: content.body,
          answer: content.answer,
        })

        yield* statements.deleteReferences(revisionId)
        yield* references.insertReferences(revisionId, content.references)

        return version
      }, InfrastructureError.wrap('OralDraftRepository')),
      essentialReferences: Effect.fn('OralDraftRepository.essentialReferences')(revisionId =>
        references
          .essentialReferences(revisionId)
          .pipe(InfrastructureError.wrap('OralDraftRepository')),
      ),
      recordReferenceVerification: Effect.fn('OralDraftRepository.recordReferenceVerification')(
        (revisionId, verification) =>
          references
            .recordReferenceVerification(revisionId, verification)
            .pipe(InfrastructureError.wrap('OralDraftRepository')),
      ),
      recordVerification: Effect.fn('OralDraftRepository.recordVerification')(function* (
        revisionId,
        { verifierId, verifiedAt, expertReasoning },
      ) {
        yield* statements.recordVerification({
          revisionId,
          verifiedAt: Option.some(verifiedAt),
          verifiedBy: Option.some(verifierId),
          verificationReasoning: expertReasoning,
        })
      }, InfrastructureError.wrap('OralDraftRepository')),
      publishDraft: Effect.fn('OralDraftRepository.publishDraft')(function* ({
        questionId,
        revisionId,
        changeKind,
      }) {
        yield* statements.publishDraft({ revisionId, changeKind })
        yield* statements.makeCurrentRevision({
          id: questionId,
          currentRevisionId: Option.some(revisionId),
        })
      }, InfrastructureError.wrap('OralDraftRepository')),
      discardDraft: Effect.fn('OralDraftRepository.discardDraft')(function* (revisionId) {
        yield* deleteRevision(revisionId)
      }, InfrastructureError.wrap('OralDraftRepository')),
      removeUnpublishedQuestion: Effect.fn('OralDraftRepository.removeUnpublishedQuestion')(
        function* (questionId) {
          const draft = yield* statements.findUnpublishedDraft(questionId)

          yield* statements.clearCurrentRevision(questionId)
          yield* statements.deleteAssignments(questionId)
          yield* statements.deleteRegionalLinks(questionId)
          yield* deleteRevision(draft.revisionId)
          yield* statements.deleteQuestion(questionId)
        },
        InfrastructureError.wrap('OralDraftRepository'),
      ),
      pathNames: Effect.fn('OralDraftRepository.pathNames')(function* (pathIds) {
        if (pathIds.length === 0) {
          return []
        }

        return yield* statements.findPathNames(pathIds)
      }, InfrastructureError.wrap('OralDraftRepository')),
      assignPaths: Effect.fn('OralDraftRepository.assignPaths')(function* (
        questionId,
        categoryId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.assignPath({ qualificationPathId: pathId, categoryId, questionId })
        }
      }, InfrastructureError.wrap('OralDraftRepository')),
      unassignPaths: Effect.fn('OralDraftRepository.unassignPaths')(function* (
        questionId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.unassignPath({ questionId, pathId })
        }
      }, InfrastructureError.wrap('OralDraftRepository')),
      moveQuestion: Effect.fn('OralDraftRepository.moveQuestion')(
        ({ id, categoryId }, move) => statements.moveQuestions({ id, categoryId, ...move }),
        InfrastructureError.wrap('OralDraftRepository'),
      ),
      regionalLinkContext: Effect.fn('OralDraftRepository.regionalLinkContext')(function* (link) {
        return yield* statements.findRegionalLinkContext(link)
      }, InfrastructureError.wrap('OralDraftRepository')),
      addRegionalLink: Effect.fn('OralDraftRepository.addRegionalLink')(function* (
        link,
        recordedAt,
      ) {
        yield* statements.addRegionalLink({
          questionId: link.questionId,
          districtChamberId: link.districtChamberId,
          sourceKind: link.sourceKind,
          recalledQuestionSetId: link.recalledSetId,
          recordedAt,
        })
      }, InfrastructureError.wrap('OralDraftRepository')),
      removeRegionalLink: Effect.fn('OralDraftRepository.removeRegionalLink')(function* (
        questionId,
        linkId,
      ) {
        const chamber = yield* statements.removeRegionalLink({ questionId, linkId })

        return Option.map(chamber, value => value.name)
      }, InfrastructureError.wrap('OralDraftRepository')),
      recordStructureChange: Effect.fn('OralDraftRepository.recordStructureChange')(function* (
        change,
      ) {
        yield* statements.addStructureChange({
          questionId: change.questionId,
          actorId: Option.some(change.actorId),
          changedAt: change.changedAt,
          kind: change.kind,
          label: Option.fromUndefinedOr(change.label),
          previousPosition: Option.fromUndefinedOr(change.previousPosition),
          position: Option.fromUndefinedOr(change.position),
        })
      }, InfrastructureError.wrap('OralDraftRepository')),
    })
  }),
)
