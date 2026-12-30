import { expect } from '@effect/vitest'
import { Cause, Effect, Exit } from 'effect'
import { contentRuleStatements } from '~backend/testing/ContentRuleStatements.js'
import { integration } from '~backend/testing/SharedApi.js'

import * as Editors from './Editors.js'
import * as PublishedQuestions from './PublishedQuestions.js'

const refusalOf = <A, E, R>(attempt: Effect.Effect<A, E, R>) =>
  Effect.exit(attempt).pipe(
    Effect.map(exit => (Exit.isFailure(exit) ? Cause.pretty(exit.cause) : 'accepted')),
  )

const immutable: unknown = expect.stringContaining('immutable')

integration('published content', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('cannot be rewritten or deleted, nor can its references', () =>
      Effect.gen(function* () {
        const statements = yield* contentRuleStatements
        const { written, oral } = yield* PublishedQuestions.citingQuestions
        const { client } = yield* Editors.editor
        const { questionId } = oral

        const check = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: { questionId },
          payload: {
            format: 'true_false',
            prompt: 'Stwierdzenie.',
            correctAnswer: true,
            explanation: Editors.oralContent('Wyjaśnienie.').body,
          },
        })

        yield* client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
          params: { questionId, checkId: check.checkId, revisionId: check.revisionId },
          payload: { version: check.version, oralRevisionId: oral.revisionId },
        })

        const refusals = yield* Effect.forEach(
          [
            statements.rewriteWrittenRevision(written.revisionId),
            statements.deleteWrittenRevision(written.revisionId),
            statements.rewriteOralRevision(oral.revisionId),
            statements.deleteOralRevision(oral.revisionId),
            statements.rewriteCheckRevision(check.revisionId),
            statements.deleteCheckRevision(check.revisionId),
            statements.rewriteReferences(written.revisionId),
            statements.deleteReferences(written.revisionId),
            statements.addReference(written.revisionId),
          ],
          refusalOf,
        )

        expect(refusals).toEqual(Array.from({ length: refusals.length }, () => immutable))
      }),
    )
  })
})
