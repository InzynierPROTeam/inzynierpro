import { imageAtEnd } from '@inzpro/domain/modules/learning-content/image-request'
import { oralQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { imageAssetIds } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option, Struct } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { DraftReviewRepository } from '../../application/ports/DraftReviewRepository.js'
import { releaseDraft } from '../../domain/DraftReview.js'
import { makeDraftReviewStatements } from './DraftReviewStatements.js'
import { makeImageRequestStatements } from './ImageRequestStatements.js'

export const layer = Layer.effect(
  DraftReviewRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const statements = makeDraftReviewStatements(sql)

    const images = makeImageRequestStatements(sql)
    const wrap = InfrastructureError.wrap('DraftReviewRepository')

    return DraftReviewRepository.of({
      requestImage: Effect.fn('LearningContent.SqlDraftReviewRepository.requestImage')(function* (
        input,
      ) {
        const target = yield* images.lockTarget(input)

        if (Option.isNone(target)) {
          return Option.none()
        }

        const { content } = target.value
        const { placement } = input.proposal

        if (
          imageAssetIds(content).length ||
          (placement !== imageAtEnd && placement > content.doc.content.length)
        ) {
          return Option.none()
        }

        return yield* images.insert(input)
      }, wrap),
      reviewImage: Effect.fn('LearningContent.SqlDraftReviewRepository.reviewImage')(
        input => images.review(input),
        wrap,
      ),
      images: Effect.fn('LearningContent.SqlDraftReviewRepository.images')(
        input => images.list(input),
        wrap,
      ),
      units: Effect.fn('LearningContent.SqlDraftReviewRepository.units')(function* (input) {
        const rows = yield* statements[input.kind].units(input)
        const units = Map.groupBy(rows, row => row.position)

        return [...units.values()].flatMap(unitRows =>
          unitRows.slice(0, 1).map(unit => ({
            ...Struct.omit(unit, ['content']),
            contents: unitRows.flatMap(row => (row.content ? [row.content] : [])),
          })),
        )
      }, wrap),
      details: Effect.fn('LearningContent.SqlDraftReviewRepository.details')(function* (input) {
        const details = yield* statements[input.kind].details(input)

        const checks =
          input.kind === oralQuestionRevision ? yield* statements[input.kind].checks(input) : []

        return { ...details, checks: [...new Set(checks.map(row => row.id))] }
      }, wrap),
      claim: Effect.fn('LearningContent.SqlDraftReviewRepository.claim')(function* (input) {
        const written = yield* statements.written_question.lockClaims(input)
        const limit = input.limit - written.length

        const oral =
          limit > 0 ? yield* statements.oral_question.lockClaims({ ...input, limit }) : []

        const claimed = yield* Effect.forEach(
          oral,
          Effect.fnUntraced(function* (draft: (typeof oral)[number]) {
            const checks = yield* statements.oral_question.checks(draft)

            return { ...draft, checks }
          }),
        )

        return [...written.map(draft => ({ ...draft, checks: [] })), ...claimed]
      }, wrap),
      release: Effect.fn('LearningContent.SqlDraftReviewRepository.release')(function* (input) {
        const released = yield* statements[input.kind].release(input)

        if (Option.isSome(released)) {
          const { kind, revisionId, version, reason, at } = input

          yield* statements[kind].appendHistory({
            revisionId,
            entry: { version, action: releaseDraft, reason, at, clientId: null },
          })
        }

        return released
      }, wrap),
      archive: Effect.fn('LearningContent.SqlDraftReviewRepository.archive')(function* ({
        kind,
        revisionId,
        version,
        clientId,
        now,
        guidelinesVersions,
      }) {
        const { review } = yield* statements[kind].failedReview(revisionId)

        yield* statements[kind].appendHistory({
          revisionId,
          entry: {
            version,
            failedReview: review,
            correctedAt: now,
            clientId,
            guidelinesVersions,
          },
        })
      }, wrap),
      route: Effect.fn('LearningContent.SqlDraftReviewRepository.route')(function* (input) {
        if (Option.isNone(yield* statements[input.kind].route(input))) {
          return false
        }

        const { kind, revisionId, version, action, reason, now, clientId } = input

        yield* statements[kind].appendHistory({
          revisionId,
          entry: { version, action, reason, at: now, clientId },
        })

        return true
      }, wrap),
      lock: Effect.fn('LearningContent.SqlDraftReviewRepository.lock')(
        input => statements[input.kind].lock(input),
        wrap,
      ),
      record: Effect.fn('LearningContent.SqlDraftReviewRepository.record')(
        (input, review) => statements[input.kind].record({ ...input, review }),
        wrap,
      ),
    })
  }),
)
