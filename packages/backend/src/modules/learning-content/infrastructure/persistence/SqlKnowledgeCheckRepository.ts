import type { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { KnowledgeCheckRepository } from '../../application/ports/KnowledgeCheckRepository.js'
import type { KnowledgeCheckDraftContent } from '../../domain/knowledge-check/KnowledgeCheck.js'
import { makeKnowledgeCheckStatements } from './KnowledgeCheckStatements.js'

export const layer = Layer.effect(
  KnowledgeCheckRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeKnowledgeCheckStatements(sql)

    const insertOptions = Effect.fnUntraced(function* (
      revisionId: OralKnowledgeCheckRevisionId,
      options: KnowledgeCheckDraftContent['options'],
    ) {
      const rows = options.map((option, index) => ({
        knowledgeCheckRevisionId: revisionId,
        optionPosition: index + 1,
        text: option.text,
        isCorrect: option.isCorrect,
      }))

      if (Arr.isReadonlyArrayNonEmpty(rows)) {
        yield* statements.addOptions(rows)
      }
    })

    return KnowledgeCheckRepository.of({
      lockCheck: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.lockCheck')(function* (
        questionId,
        checkId,
      ) {
        yield* statements.lockCheck(checkId)

        const check = yield* statements.findEditableCheck({ questionId, checkId })

        return Option.map(check, row => ({
          id: checkId,
          currentRevisionId: row.currentRevisionId,
          published: row.published,
          withdrawn: row.withdrawn,
          outdated: row.outdated,
          draft: Option.all({
            revisionId: Option.fromNullOr(row.draftRevisionId),
            version: Option.fromNullOr(row.draftVersion),
          }),
        }))
      }, InfrastructureError.wrap('KnowledgeCheckRepository')),
      createCheck: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.createCheck')(function* ({
        questionId,
        oralRevisionId,
        authorId,
        content,
        origin,
      }) {
        const { id: checkId } = yield* statements.addCheck({ questionId })

        const draft = yield* statements.addDraft({
          knowledgeCheckId: checkId,
          questionId,
          oralRevisionId,
          format: content.format,
          prompt: content.prompt,
          explanation: content.explanation,
          authorId: Option.some(authorId),
          origin,
        })

        yield* insertOptions(draft.revisionId, content.options)
        yield* statements.makeCurrentRevision({
          id: checkId,
          currentRevisionId: Option.some(draft.revisionId),
        })

        return { questionId, checkId, ...draft }
      }, InfrastructureError.wrap('KnowledgeCheckRepository')),
      revisionPublication: Effect.fn(
        'LearningContent.SqlKnowledgeCheckRepository.revisionPublication',
      )(function* (checkId, revisionId) {
        return yield* statements.findRevisionPublication({ checkId, revisionId })
      }, InfrastructureError.wrap('KnowledgeCheckRepository')),
      publishableContent: Effect.fn(
        'LearningContent.SqlKnowledgeCheckRepository.publishableContent',
      )(function* (revisionId) {
        const revision = yield* statements.findPublishableRevision(revisionId)

        if (Option.isNone(revision)) {
          return Option.none()
        }

        const options = yield* statements.findOptions(revisionId)

        return Option.some({ ...revision.value, options })
      }, InfrastructureError.wrap('KnowledgeCheckRepository')),
      copyRevision: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.copyRevision')(
        function* (copy) {
          const draft = yield* statements.copyRevision(copy)

          yield* statements.copyOptions({
            revisionId: draft.revisionId,
            sourceRevisionId: copy.sourceRevisionId,
          })

          return draft
        },
        InfrastructureError.wrap('KnowledgeCheckRepository'),
      ),
      saveDraft: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.saveDraft')(function* ({
        revisionId,
        oralRevisionId,
        content,
      }) {
        const { version } = yield* statements.saveDraft({
          revisionId,
          oralRevisionId,
          format: content.format,
          prompt: content.prompt,
          explanation: content.explanation,
        })

        yield* statements.deleteOptions(revisionId)
        yield* insertOptions(revisionId, content.options)

        return version
      }, InfrastructureError.wrap('KnowledgeCheckRepository')),
      discardDraft: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.discardDraft')(
        function* (revisionId) {
          yield* statements.deleteDraft(revisionId)
        },
        InfrastructureError.wrap('KnowledgeCheckRepository'),
      ),
      removeCheck: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.removeCheck')(function* (
        checkId,
      ) {
        yield* statements.clearCurrentRevision(checkId)
        yield* statements.deleteRevisions(checkId)
        yield* statements.deleteCheck(checkId)
      }, InfrastructureError.wrap('KnowledgeCheckRepository')),
      withdrawRevision: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.withdrawRevision')(
        function* (withdrawal) {
          yield* statements.withdrawRevision(withdrawal)
        },
        InfrastructureError.wrap('KnowledgeCheckRepository'),
      ),
      publishDraft: Effect.fn('LearningContent.SqlKnowledgeCheckRepository.publishDraft')(
        function* ({ checkId, revisionId, oralRevisionId }) {
          yield* statements.publishDraft({ revisionId, oralRevisionId })
          yield* statements.makeCurrentRevision({
            id: checkId,
            currentRevisionId: Option.some(revisionId),
          })
        },
        InfrastructureError.wrap('KnowledgeCheckRepository'),
      ),
    })
  }),
)
