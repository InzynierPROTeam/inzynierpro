import { type OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  type OralQuestionCategoryId,
  type PathOralCategoryPosition,
} from '@inzpro/domain/modules/learning-content/oral-question-category'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { type initialRevision } from '@inzpro/domain/modules/learning-content/question-revision'
import { type ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  type QuestionRevisionId,
  type WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { type QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { plainText } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Option } from 'effect'
import * as Search from '~backend/modules/search/layers.js'
import { SearchIndex } from '~backend/modules/search/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import {
  type NewQuestionReference,
  type NewOralKnowledgeCheck,
  type NewOralQuestion,
  type NewOralRevision,
  type NewQuestion,
  type NewQuestionRevision,
  type OralDraftEdit,
  type OralQuestionAssignment,
  type OralQuestionCategory,
  type OralRevisionWithdrawal,
  type QuestionRevisionWithdrawal,
  type RegionalQuestionLink,
} from './LearningContentModel.js'
import { LearningContentStatements } from './LearningContentStatements.js'

type ReferenceRevision =
  | { readonly writtenRevisionId: QuestionRevisionId }
  | { readonly oralRevisionId: OralRevisionId }

type LearningContentWrites = {
  readonly attachQuestion: (
    pathId: QualificationPathId,
    documentId: ReferenceDocumentId,
    questionId: WrittenQuestionId,
  ) => Effect.Effect<void, InfrastructureError>
  readonly createQuestion: (
    question: NewQuestion,
    changeKind: typeof initialRevision,
  ) => Effect.Effect<void, InfrastructureError>
  readonly publishRevision: (
    revision: NewQuestionRevision,
  ) => Effect.Effect<void, InfrastructureError>
  readonly addWrittenReference: (
    revisionId: QuestionRevisionId,
    reference: NewQuestionReference,
  ) => Effect.Effect<void, InfrastructureError>
  readonly withdrawRevision: (
    withdrawal: QuestionRevisionWithdrawal,
  ) => Effect.Effect<void, InfrastructureError>
  readonly createOralCategory: (
    category: OralQuestionCategory,
  ) => Effect.Effect<void, InfrastructureError>
  readonly createOralQuestion: (
    question: NewOralQuestion,
    changeKind: typeof initialRevision,
  ) => Effect.Effect<void, InfrastructureError>
  readonly hasOralCategory: (
    pathId: QualificationPathId,
    categoryId: OralQuestionCategoryId,
  ) => Effect.Effect<boolean, InfrastructureError>
  readonly nextOralCategoryPosition: (
    pathId: QualificationPathId,
  ) => Effect.Effect<PathOralCategoryPosition, InfrastructureError>
  readonly attachOralCategory: (
    pathId: QualificationPathId,
    categoryId: OralQuestionCategoryId,
    position: PathOralCategoryPosition,
  ) => Effect.Effect<void, InfrastructureError>
  readonly assignOralQuestion: (
    pathId: QualificationPathId,
    question: OralQuestionAssignment,
  ) => Effect.Effect<void, InfrastructureError>
  readonly linkOralQuestionToChamber: (
    link: RegionalQuestionLink,
  ) => Effect.Effect<void, InfrastructureError>
  readonly editOralDraft: (edit: OralDraftEdit) => Effect.Effect<void, InfrastructureError>
  readonly publishOralRevision: (
    revision: NewOralRevision,
  ) => Effect.Effect<void, InfrastructureError>
  readonly createKnowledgeCheck: (
    check: NewOralKnowledgeCheck,
  ) => Effect.Effect<void, InfrastructureError>
  readonly withdrawOralRevision: (
    withdrawal: OralRevisionWithdrawal,
  ) => Effect.Effect<void, InfrastructureError>
}

export const LearningContentRepository = Effect.gen(function* () {
  const searchIndex = yield* SearchIndex.pipe(Effect.provide(Search.adapters))
  const learningContentStatements = yield* LearningContentStatements

  const insertReferences = Effect.fn(
    'LearningContent.LearningContentFixtureWrites.insertReferences',
  )(function* (revision: ReferenceRevision, references: ReadonlyArray<NewQuestionReference>) {
    const writtenRevisionId =
      'writtenRevisionId' in revision ? Option.some(revision.writtenRevisionId) : Option.none()

    const oralRevisionId =
      'oralRevisionId' in revision ? Option.some(revision.oralRevisionId) : Option.none()

    for (const [index, reference] of references.entries()) {
      yield* learningContentStatements.addReference({
        writtenRevisionId,
        oralRevisionId,
        position: QuestionReferencePosition.make(index + 1),
        documentId: reference.documentId,
        address: reference.address,
        pdfPage: reference.page,
        kind: reference.kind,
        isCritical: reference.isCritical,
      })
    }
  })

  return {
    attachQuestion: Effect.fn('LearningContent.LearningContentFixtureWrites.attachQuestion')(
      function* (pathId, documentId, questionId) {
        yield* learningContentStatements.attachQuestion({
          qualificationPathId: pathId,
          documentId,
          questionId,
        })
      },
      InfrastructureError.wrap('LearningContentRepository'),
    ),
    createQuestion: Effect.fn('LearningContent.LearningContentFixtureWrites.createQuestion')(
      function* (question, changeKind) {
        yield* learningContentStatements.addWrittenQuestion({
          id: question.id,
          documentId: question.documentId,
        })
        yield* learningContentStatements.addInitialWrittenRevision({
          changeKind: Option.some(changeKind),
          id: question.revisionId,
          questionId: question.id,
          body: question.body,
          explanation: question.explanation,
        })

        for (const answer of question.answers) {
          yield* learningContentStatements.addAnswer(answer)
        }

        yield* insertReferences({ writtenRevisionId: question.revisionId }, question.references)

        if (question.published) {
          yield* learningContentStatements.publishWrittenRevision(question.revisionId)
        }

        yield* learningContentStatements.makeCurrentWrittenRevision({
          id: question.id,
          currentRevisionId: Option.some(question.revisionId),
        })
        yield* searchIndex.written(question.id)
        yield* learningContentStatements.attachQuestion({
          qualificationPathId: question.qualificationPathId,
          documentId: question.documentId,
          questionId: question.id,
        })
      },
      InfrastructureError.wrap('LearningContentRepository'),
    ),
    publishRevision: Effect.fn('LearningContent.LearningContentFixtureWrites.publishRevision')(
      function* (revision) {
        yield* learningContentStatements.addWrittenRevision({
          id: revision.revisionId,
          questionId: revision.questionId,
          body: revision.body,
          explanation: revision.explanation,
          changeKind: revision.changeKind,
        })

        for (const answer of revision.answers) {
          yield* learningContentStatements.addAnswer(answer)
        }

        yield* insertReferences({ writtenRevisionId: revision.revisionId }, revision.references)
        yield* learningContentStatements.publishWrittenRevision(revision.revisionId)
        yield* learningContentStatements.makeCurrentWrittenRevision({
          id: revision.questionId,
          currentRevisionId: Option.some(revision.revisionId),
        })
        yield* searchIndex.written(revision.questionId)
      },
      InfrastructureError.wrap('LearningContentRepository'),
    ),
    addWrittenReference: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.addWrittenReference',
    )(function* (revisionId, reference) {
      yield* learningContentStatements.appendWrittenReference({
        revisionId,
        documentId: reference.documentId,
        address: reference.address,
        pdfPage: reference.page,
        kind: reference.kind,
        isCritical: reference.isCritical,
      })
    }, InfrastructureError.wrap('LearningContentRepository')),
    withdrawRevision: Effect.fn('LearningContent.LearningContentFixtureWrites.withdrawRevision')(
      function* (withdrawal) {
        yield* learningContentStatements.withdrawWrittenRevision(withdrawal)
        yield* searchIndex.writtenRevision(withdrawal.revisionId)
      },
      InfrastructureError.wrap('LearningContentRepository'),
    ),
    createOralCategory: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.createOralCategory',
    )(function* (category) {
      yield* learningContentStatements.addOralCategory(category)
    }, InfrastructureError.wrap('LearningContentRepository')),
    createOralQuestion: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.createOralQuestion',
    )(function* (question, changeKind) {
      yield* learningContentStatements.addOralQuestion({
        id: question.id,
        categoryId: question.categoryId,
        categoryPosition: question.position,
      })
      yield* learningContentStatements.addInitialOralRevision({
        bodyText: plainText(question.body),
        changeKind: Option.some(changeKind),
        id: question.revisionId,
        questionId: question.id,
        body: question.body,
        answer: question.answer,
      })
      yield* insertReferences({ oralRevisionId: question.revisionId }, question.references)

      if (question.published) {
        yield* learningContentStatements.publishOralRevision(question.revisionId)
      }

      yield* learningContentStatements.makeCurrentOralRevision({
        id: question.id,
        currentRevisionId: Option.some(question.revisionId),
      })
      yield* searchIndex.oral(question.id)
    }, InfrastructureError.wrap('LearningContentRepository')),
    hasOralCategory: Effect.fn('LearningContent.LearningContentFixtureWrites.hasOralCategory')(
      function* (pathId, categoryId) {
        return Option.isSome(
          yield* learningContentStatements.findOralCategory({ pathId, categoryId }),
        )
      },
      InfrastructureError.wrap('LearningContentRepository'),
    ),
    nextOralCategoryPosition: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.nextOralCategoryPosition',
    )(function* (pathId) {
      const { position } = yield* learningContentStatements.findNextOralCategoryPosition(pathId)

      return position
    }, InfrastructureError.wrap('LearningContentRepository')),
    attachOralCategory: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.attachOralCategory',
    )(function* (pathId, categoryId, position) {
      yield* learningContentStatements.attachOralCategory({
        qualificationPathId: pathId,
        categoryId,
        position,
      })
    }, InfrastructureError.wrap('LearningContentRepository')),
    assignOralQuestion: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.assignOralQuestion',
    )(function* (pathId, question) {
      yield* learningContentStatements.assignOralQuestion({
        qualificationPathId: pathId,
        categoryId: question.categoryId,
        questionId: question.id,
      })
    }, InfrastructureError.wrap('LearningContentRepository')),
    linkOralQuestionToChamber: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.linkOralQuestionToChamber',
    )(function* (link) {
      yield* learningContentStatements.addRegionalLink({
        ...link,
        sourceKind: Option.some(link.sourceKind),
        recalledQuestionSetId: Option.none(),
      })
    }, InfrastructureError.wrap('LearningContentRepository')),
    editOralDraft: Effect.fn('LearningContent.LearningContentFixtureWrites.editOralDraft')(
      function* (edit) {
        yield* learningContentStatements.editOralRevision({
          ...edit,
          bodyText: plainText(edit.body),
        })
      },
      InfrastructureError.wrap('LearningContentRepository'),
    ),
    publishOralRevision: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.publishOralRevision',
    )(function* (revision) {
      yield* learningContentStatements.addOralRevision({
        bodyText: plainText(revision.body),
        id: revision.revisionId,
        questionId: revision.questionId,
        body: revision.body,
        answer: revision.answer,
        changeKind: Option.some(revision.changeKind),
      })
      yield* insertReferences({ oralRevisionId: revision.revisionId }, revision.references)
      yield* learningContentStatements.publishOralRevision(revision.revisionId)
      yield* learningContentStatements.makeCurrentOralRevision({
        id: revision.questionId,
        currentRevisionId: Option.some(revision.revisionId),
      })
      yield* searchIndex.oral(revision.questionId)
    }, InfrastructureError.wrap('LearningContentRepository')),
    createKnowledgeCheck: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.createKnowledgeCheck',
    )(function* (check) {
      const options = check.options.map((option, index) => ({
        id: option.id,
        knowledgeCheckRevisionId: check.revisionId,
        optionPosition: index + 1,
        text: option.text,
        isCorrect: option.isCorrect,
      }))

      yield* learningContentStatements.addKnowledgeCheck({
        id: check.id,
        questionId: check.questionId,
      })
      yield* learningContentStatements.addKnowledgeCheckRevision({
        id: check.revisionId,
        knowledgeCheckId: check.id,
        questionId: check.questionId,
        oralRevisionId: check.oralRevisionId,
        format: check.format,
        prompt: check.prompt,
        explanation: check.explanation,
      })

      if (Arr.isReadonlyArrayNonEmpty(options)) {
        yield* learningContentStatements.addKnowledgeCheckOptions(options)
      }

      if (check.published) {
        yield* learningContentStatements.publishKnowledgeCheckRevision(check.revisionId)
      }

      yield* learningContentStatements.makeCurrentKnowledgeCheckRevision({
        id: check.id,
        currentRevisionId: Option.some(check.revisionId),
      })
    }, InfrastructureError.wrap('LearningContentRepository')),
    withdrawOralRevision: Effect.fn(
      'LearningContent.LearningContentFixtureWrites.withdrawOralRevision',
    )(function* (withdrawal) {
      yield* learningContentStatements.withdrawOralRevision(withdrawal)
      yield* searchIndex.oralRevision(withdrawal.revisionId)
    }, InfrastructureError.wrap('LearningContentRepository')),
  } satisfies LearningContentWrites
})
