import { type OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { plainText } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { OralQuestionRepository } from '../../application/ports/OralQuestionRepository.js'
import { makeOralQuestionStatements } from './OralQuestionStatements.js'
import { questionDraftReferences } from './QuestionReferenceWriteStatements.js'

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
      lockQuestion: Effect.fn('SqlOralQuestionRepository.lockQuestion')(function* (questionId) {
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
      lockQuestionCategory: Effect.fn('SqlOralQuestionRepository.lockQuestionCategory')(function* (
        questionId,
      ) {
        return Option.isSome(yield* statements.lockQuestionCategory(questionId))
      }, InfrastructureError.wrap('OralQuestionRepository')),
      publishableContent: Effect.fn('SqlOralQuestionRepository.publishableContent')(function* (
        revisionId,
      ) {
        return yield* statements.findPublishableContent(revisionId)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      revisionPublication: Effect.fn('SqlOralQuestionRepository.revisionPublication')(function* (
        questionId,
        revisionId,
      ) {
        return yield* statements.findRevisionPublication({ questionId, revisionId })
      }, InfrastructureError.wrap('OralQuestionRepository')),
      withdrawRevision: Effect.fn('SqlOralQuestionRepository.withdrawRevision')(function* (
        withdrawal,
      ) {
        yield* statements.withdrawRevision(withdrawal)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      lockCategory: Effect.fn('SqlOralQuestionRepository.lockCategory')(function* (categoryId) {
        return Option.isSome(yield* statements.lockCategory(categoryId))
      }, InfrastructureError.wrap('OralQuestionRepository')),
      pathIdsWithCategory: Effect.fn('SqlOralQuestionRepository.pathIdsWithCategory')(function* (
        categoryId,
      ) {
        const rows = yield* statements.findCategoryPaths(categoryId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      assignedPathIds: Effect.fn('SqlOralQuestionRepository.assignedPathIds')(function* (
        questionId,
      ) {
        const rows = yield* statements.findAssignedPaths(questionId)

        return rows.map(row => row.pathId)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      createQuestion: Effect.fn('SqlOralQuestionRepository.createQuestion')(function* ({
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
          bodyText: plainText(content.body),
          answer: content.answer,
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
      }, InfrastructureError.wrap('OralQuestionRepository')),
      copyRevisionToDraft: Effect.fn('SqlOralQuestionRepository.copyRevisionToDraft')(function* ({
        questionId,
        sourceRevisionId,
        authorId,
        origin,
      }) {
        const draft = yield* statements.copyRevisionToDraft({ sourceRevisionId, authorId, origin })
        yield* statements.copyReferences({ revisionId: draft.revisionId, sourceRevisionId })

        return { questionId, ...draft }
      }, InfrastructureError.wrap('OralQuestionRepository')),
      saveDraft: Effect.fn('SqlOralQuestionRepository.saveDraft')(function* (revisionId, content) {
        const { version } = yield* statements.saveDraft({
          revisionId,
          body: content.body,
          bodyText: plainText(content.body),
          answer: content.answer,
        })

        yield* statements.deleteReferences(revisionId)
        yield* references.insertReferences(revisionId, content.references)

        return version
      }, InfrastructureError.wrap('OralQuestionRepository')),
      essentialReferences: Effect.fn('SqlOralQuestionRepository.essentialReferences')(revisionId =>
        references
          .essentialReferences(revisionId)
          .pipe(InfrastructureError.wrap('OralQuestionRepository')),
      ),
      recordReferenceVerification: Effect.fn(
        'SqlOralQuestionRepository.recordReferenceVerification',
      )((revisionId, verification) =>
        references
          .recordReferenceVerification(revisionId, verification)
          .pipe(InfrastructureError.wrap('OralQuestionRepository')),
      ),
      recordVerification: Effect.fn('SqlOralQuestionRepository.recordVerification')(function* (
        revisionId,
        { verifierId, verifiedAt, expertReasoning },
      ) {
        yield* statements.recordVerification({
          revisionId,
          verifiedAt: Option.some(verifiedAt),
          verifiedBy: Option.some(verifierId),
          verificationReasoning: expertReasoning,
        })
      }, InfrastructureError.wrap('OralQuestionRepository')),
      publishDraft: Effect.fn('SqlOralQuestionRepository.publishDraft')(function* ({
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
      discardDraft: Effect.fn('SqlOralQuestionRepository.discardDraft')(function* (revisionId) {
        yield* deleteRevision(revisionId)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      removeUnpublishedQuestion: Effect.fn('SqlOralQuestionRepository.removeUnpublishedQuestion')(
        function* (questionId) {
          const draft = yield* statements.findUnpublishedDraft(questionId)

          yield* statements.clearCurrentRevision(questionId)
          yield* statements.deleteAssignments(questionId)
          yield* statements.deleteRegionalLinks(questionId)
          yield* deleteRevision(draft.revisionId)
          yield* statements.deleteQuestion(questionId)
        },
        InfrastructureError.wrap('OralQuestionRepository'),
      ),
      pathNames: Effect.fn('SqlOralQuestionRepository.pathNames')(function* (pathIds) {
        if (pathIds.length === 0) {
          return []
        }

        return yield* statements.findPathNames(pathIds)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      assignPaths: Effect.fn('SqlOralQuestionRepository.assignPaths')(function* (
        questionId,
        categoryId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.assignPath({ qualificationPathId: pathId, categoryId, questionId })
        }
      }, InfrastructureError.wrap('OralQuestionRepository')),
      unassignPaths: Effect.fn('SqlOralQuestionRepository.unassignPaths')(function* (
        questionId,
        pathIds,
      ) {
        for (const pathId of pathIds) {
          yield* statements.unassignPath({ questionId, pathId })
        }
      }, InfrastructureError.wrap('OralQuestionRepository')),
      moveQuestion: Effect.fn('SqlOralQuestionRepository.moveQuestion')(
        ({ id, categoryId }, move) => statements.moveQuestions({ id, categoryId, ...move }),
        InfrastructureError.wrap('OralQuestionRepository'),
      ),
      regionalLinkContext: Effect.fn('SqlOralQuestionRepository.regionalLinkContext')(function* (
        link,
      ) {
        return yield* statements.findRegionalLinkContext(link)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      addRegionalLink: Effect.fn('SqlOralQuestionRepository.addRegionalLink')(function* (link) {
        yield* statements.addRegionalLink({
          questionId: link.questionId,
          districtChamberId: link.districtChamberId,
          sourceKind: link.sourceKind,
          recalledQuestionSetId: link.recalledSetId,
        })
      }, InfrastructureError.wrap('OralQuestionRepository')),
      removeRegionalLink: Effect.fn('SqlOralQuestionRepository.removeRegionalLink')(function* (
        questionId,
        linkId,
      ) {
        const chamber = yield* statements.removeRegionalLink({ questionId, linkId })

        return Option.map(chamber, value => value.name)
      }, InfrastructureError.wrap('OralQuestionRepository')),
      addStructureChange: Effect.fn('SqlOralQuestionRepository.addStructureChange')(function* (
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
      }, InfrastructureError.wrap('OralQuestionRepository')),
    })
  }),
)
