import type { Uuid } from '@inzpro/domain/common/id'
import {
  checkImageField,
  illustration,
} from '@inzpro/domain/modules/learning-content/image-request'
import {
  OralQuestionId,
  OralRevisionId,
} from '@inzpro/domain/modules/learning-content/oral-question'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import {
  expertVerification,
  sourceVerification,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  WrittenQuestionId,
  QuestionRevisionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { plainText } from '@inzpro/rich-content/rich-content'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as ContentValidityPolicy from '../domain/ContentValidityPolicy.js'
import { DraftReview } from '../domain/DraftReview.js'
import * as PathAssignmentPolicy from '../domain/PathAssignmentPolicy.js'
import type { WrittenDraftContent, OralDraftContent } from '../domain/QuestionDraft.js'
import type { DraftVerification } from '../domain/QuestionDraft.js'
import * as VerificationPolicy from '../domain/VerificationPolicy.js'
import { requireStoredImages, requireReferencedDocuments } from './DraftContent.js'
import { ContentProposalRepository } from './ports/ContentProposalRepository.js'
import {
  DraftReviewRepository,
  type ReviewRequest,
  type CorrectionRequest,
} from './ports/DraftReviewRepository.js'
import { OralQuestionRepository } from './ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from './ports/OralQuestionStructureRepository.js'
import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'

export class ReviewRefused extends Schema.TaggedError<
  ReviewRefused,
  { readonly brand: unique symbol }
>()('ReviewRefused', { message: Schema.String }) {}

const reject = (message: string) => new ReviewRefused({ message })

type Decision = DraftReview & {
  readonly reasoning?: string
  readonly checkRevisionIds?: ReadonlyArray<Uuid>
}

export class DraftReviewService extends Context.Service<
  DraftReviewService,
  {
    readonly requestImage: DraftReviewRepository['Service']['requestImage']
    readonly reviewImage: DraftReviewRepository['Service']['reviewImage']
    readonly images: DraftReviewRepository['Service']['images']
    readonly claim: DraftReviewRepository['Service']['claim']
    readonly route: DraftReviewRepository['Service']['route']
    readonly correct: (
      request: typeof CorrectionRequest.Type,
      content: WrittenDraftContent | OralDraftContent,
    ) => Effect.Effect<QuestionDraftVersion, InfrastructureError | ReviewRefused>
    readonly decide: (
      request: typeof ReviewRequest.Type,
      review: Decision,
    ) => Effect.Effect<void, InfrastructureError | ReviewRefused>
  }
>()('backend/learning-content/DraftReviewService') {
  static readonly layer = Layer.effect(
    DraftReviewService,
    Effect.gen(function* () {
      const draftReviewRepository = yield* DraftReviewRepository
      const writtenQuestionRepository = yield* WrittenQuestionRepository
      const oralQuestionRepository = yield* OralQuestionRepository
      const contentProposalRepository = yield* ContentProposalRepository

      const referenceDocuments = yield* ReferenceDocuments
      const storedFiles = yield* StoredFiles
      const oralQuestionStructureRepository = yield* OralQuestionStructureRepository

      const lock = Effect.fnUntraced(function* (request: typeof ReviewRequest.Type) {
        if (request.kind === writtenQuestionRevision) {
          yield* writtenQuestionRepository.lockQuestion(WrittenQuestionId.make(request.questionId))
        } else {
          yield* oralQuestionRepository.lockQuestion(OralQuestionId.make(request.questionId))
        }

        return yield* draftReviewRepository.lock(request)
      })

      return DraftReviewService.of({
        route: input => draftReviewRepository.route(input),
        correct: Effect.fn('LearningContent.DraftReviewService.correct')(
          function* (request, content) {
            const draft = yield* lock(request)

            if (Option.isNone(draft) || !draft.value.reasons.length) {
              return yield* reject('Claim the current failed draft before correcting it.')
            }

            yield* draftReviewRepository.archive(request)
            yield* requireReferencedDocuments(referenceDocuments, content.references)
            const { questionId, revisionId } = request

            const paths =
              request.kind === writtenQuestionRevision
                ? yield* writtenQuestionRepository.assignedPathIds(
                    WrittenQuestionId.make(questionId),
                  )
                : yield* oralQuestionStructureRepository.assignedPathIds(
                    OralQuestionId.make(questionId),
                  )

            if (content.classification) {
              yield* PathAssignmentPolicy.requireAssignedImportance(content.classification, paths)
            }

            if ('answers' in content && request.kind === writtenQuestionRevision) {
              yield* requireStoredImages(storedFiles, [content.explanation])

              return yield* writtenQuestionRepository.saveDraft(
                QuestionRevisionId.make(revisionId),
                content,
              )
            }

            if ('answer' in content && request.kind !== writtenQuestionRevision) {
              yield* requireStoredImages(storedFiles, [
                content.body,
                content.answer,
                ...(content.expansion ? [content.expansion] : []),
              ])

              return yield* oralQuestionRepository.saveDraft(
                OralRevisionId.make(revisionId),
                content,
              )
            }

            return yield* reject('Wrong question kind.')
          },
          Effect.catchTags({
            ContentImageNotFound: () => Effect.fail(reject('Unknown image.')),
            ReferencedDocumentNotFound: () => Effect.fail(reject('Unknown document.')),
            UnavailableQuestionPath: () => Effect.fail(reject('Unassigned path.')),
          }),
        ),
        requestImage: Effect.fn('LearningContent.DraftReviewService.requestImage')(
          function* (input) {
            const { kind, field, checkId, prompt, editionId, page } = input.proposal

            if (
              (field === checkImageField) !== (checkId !== undefined) ||
              (kind === illustration
                ? !prompt || editionId !== undefined || page !== undefined
                : !editionId || prompt !== undefined)
            ) {
              return Option.none()
            }

            if (editionId) {
              const edition = yield* referenceDocuments.requireEdition(editionId).pipe(
                Effect.asSome,
                Effect.catchTag('ReferenceDocumentNotFound', () => Effect.succeedNone),
              )

              if (Option.isNone(edition) || Option.isNone(edition.value.pdfAssetId)) {
                return Option.none()
              }

              const file = yield* storedFiles.pdf(edition.value.pdfAssetId.value)

              if (Option.isNone(file) || (page !== undefined && page > file.value.pageCount)) {
                return Option.none()
              }
            }

            return yield* draftReviewRepository.requestImage(input)
          },
        ),
        reviewImage: input => draftReviewRepository.reviewImage(input),
        images: input => draftReviewRepository.images(input),
        claim: input => draftReviewRepository.claim(input),
        decide: Effect.fn('LearningContent.DraftReviewService.decide')(
          function* (request, decision) {
            const { reasoning, checkRevisionIds = [], ...review } = decision
            const { actorId, revisionId, kind } = request
            const isWritten = kind === writtenQuestionRevision

            const draft = yield* lock(request)

            if (Option.isNone(draft) || draft.value.reasons.length > 0) {
              return yield* reject(
                'Draft is stale, claimed by another client or waiting for correction.',
              )
            }

            const details = yield* draftReviewRepository.details(request)

            if (Option.isSome(details.blocker)) {
              return yield* reject(
                `The draft is held for review: ${details.blocker.value} Release it with route_draft first.`,
              )
            }

            if (review.reasons.length > 0) {
              return yield* draftReviewRepository.record(request, review)
            }

            const units = yield* draftReviewRepository.units(request)

            for (const unit of units) {
              const quote = review.quotes.find(q => q.position === unit.position)
              const failure = (reason: string) => reject(`Reference ${unit.position}: ${reason}`)

              if (!quote || reasoning) {
                return yield* failure('a quote is required.')
              }

              if (quote.address !== unit.address) {
                return yield* failure('wrong unit.')
              }

              if (quote.editionId !== unit.editionId || !unit.inScope) {
                return yield* failure('edition is not in force on every assigned path.')
              }

              if (!VerificationPolicy.containsQuote(unit.contents.map(plainText), quote.quote)) {
                return yield* failure(
                  `quote at least ${VerificationPolicy.minimumQuotedWords} consecutive words of the cited unit and its subunits, or one of them whole.`,
                )
              }
            }

            const extra = review.quotes.find(
              (q, index) =>
                !units.some(unit => unit.position === q.position) ||
                review.quotes.findIndex(other => other.position === q.position) !== index,
            )

            if (extra) {
              return yield* reject(
                `Reference ${extra.position}: duplicate or nonessential reference.`,
              )
            }

            if (!details.complete) {
              return yield* reject('Check eligible paths, importance, difficulty and oral flags.')
            }

            if (!units.length && (!details.expertAllowed || !reasoning)) {
              return yield* reject(
                'Expert reasoning is required and is only allowed for a topic or practical question without a legal basis.',
              )
            }

            if (!isWritten) {
              if (!details.checks.length && Option.isNone(review.noChecksReason)) {
                return yield* reject('Explain why the question has no checks.')
              }

              if (
                details.checks.length > VerificationPolicy.maximumVerifiedChecks ||
                details.checks.length !== checkRevisionIds.length ||
                !details.checks.every(id => checkRevisionIds.includes(id))
              ) {
                return yield* reject('Verify every compatible knowledge check.')
              }
            }

            const verification: DraftVerification = reasoning
              ? { kind: expertVerification, reasoning }
              : {
                  kind: sourceVerification,
                  references: review.quotes.map(q => ({ ...q, reasoning: q.quote })),
                }

            const valid = isWritten
              ? Option.exists(
                  yield* writtenQuestionRepository.publishableContent(
                    QuestionRevisionId.make(revisionId),
                  ),
                  ContentValidityPolicy.isPublishableWrittenContent,
                )
              : Option.exists(
                  yield* oralQuestionRepository.publishableContent(OralRevisionId.make(revisionId)),
                  ContentValidityPolicy.isPublishableOralContent,
                )

            if (!valid) {
              return yield* reject('The answer, explanation or path classification is incomplete.')
            }

            if (yield* contentProposalRepository.awaitsCompatibilityCheck(revisionId)) {
              return yield* reject('A compatibility check is still pending.')
            }

            const evidence = {
              review: { ...review, checkRevisionIds },
              verifierId: actorId,
              verifiedAt: request.now,
              expertReasoning: VerificationPolicy.expertReasoning(verification),
            }

            if (isWritten) {
              const id = QuestionRevisionId.make(revisionId)

              for (const reference of VerificationPolicy.checkedReferences(verification)) {
                yield* writtenQuestionRepository.recordReferenceVerification(id, reference)
              }

              yield* writtenQuestionRepository.recordVerification(id, evidence)
            } else {
              const id = OralRevisionId.make(revisionId)

              for (const reference of VerificationPolicy.checkedReferences(verification)) {
                yield* oralQuestionRepository.recordReferenceVerification(id, reference)
              }

              yield* oralQuestionRepository.recordVerification(id, evidence)
            }
          },
        ),
      })
    }),
  )
}
