import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Array as Arr, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { LearningContentRepository } from '~backend/modules/learning-content/application/LearningContentRepository.js'
import { type NewQuestionReference } from '~backend/modules/learning-content/domain/LearningContentModel.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { makeLearningContentStatements } from './LearningContentStatements.js'

type ReferenceRevision =
  | { readonly writtenRevisionId: QuestionRevisionId }
  | { readonly oralRevisionId: OralRevisionId }

const sectionBatchSize = 500

export const layer = Layer.effect(
  LearningContentRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeLearningContentStatements(sql)

    const insertReferences = Effect.fn('LearningContentRepository.insertReferences')(function* (
      revision: ReferenceRevision,
      references: ReadonlyArray<NewQuestionReference>,
    ) {
      const writtenRevisionId =
        'writtenRevisionId' in revision ? Option.some(revision.writtenRevisionId) : Option.none()

      const oralRevisionId =
        'oralRevisionId' in revision ? Option.some(revision.oralRevisionId) : Option.none()

      for (const [index, reference] of references.entries()) {
        yield* statements.addReference({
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

    return LearningContentRepository.of({
      createAsset: Effect.fn('LearningContentRepository.createAsset')(function* (asset) {
        yield* statements.addAsset({
          id: asset.id,
          storageKey: asset.storageKey,
          mediaType: asset.mediaType,
          width: 'width' in asset ? Option.some(asset.width) : Option.none(),
          height: 'height' in asset ? Option.some(asset.height) : Option.none(),
          sizeBytes: asset.size,
          pageCount: 'pageCount' in asset ? Option.some(asset.pageCount) : Option.none(),
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      createDocument: Effect.fn('LearningContentRepository.createDocument')(function* (document) {
        yield* statements.addDocument(document)
      }, InfrastructureError.wrap('LearningContentRepository')),
      createEdition: Effect.fn('LearningContentRepository.createEdition')(function* (edition) {
        yield* statements.addEdition(edition)
      }, InfrastructureError.wrap('LearningContentRepository')),
      addEditionSections: Effect.fn('LearningContentRepository.addEditionSections')(function* (
        sections,
      ) {
        for (const batch of Arr.chunksOf(sections, sectionBatchSize)) {
          yield* statements.addEditionSections(batch)
        }
      }, InfrastructureError.wrap('LearningContentRepository')),
      saveSectionContent: Effect.fn('LearningContentRepository.saveSectionContent')(function* (
        section,
      ) {
        yield* statements.saveSectionContent(section)
      }, InfrastructureError.wrap('LearningContentRepository')),
      publishEdition: Effect.fn('LearningContentRepository.publishEdition')(function* (editionId) {
        yield* statements.publishEdition(editionId)
      }, InfrastructureError.wrap('LearningContentRepository')),
      recordSectionRelocation: Effect.fn('LearningContentRepository.recordSectionRelocation')(
        function* (relocation) {
          yield* statements.addSectionRelocation(relocation)
        },
        InfrastructureError.wrap('LearningContentRepository'),
      ),
      makeCurrentEdition: Effect.fn('LearningContentRepository.makeCurrentEdition')(function* (
        documentId,
        editionId,
      ) {
        yield* statements.makeCurrentEdition({ documentId, editionId })
      }, InfrastructureError.wrap('LearningContentRepository')),
      nextDocumentPosition: Effect.fn('LearningContentRepository.nextDocumentPosition')(function* (
        pathId,
      ) {
        const { position } = yield* statements.findNextDocumentPosition(pathId)

        return position
      }, InfrastructureError.wrap('LearningContentRepository')),
      attachDocument: Effect.fn('LearningContentRepository.attachDocument')(function* (
        pathId,
        documentId,
        position,
      ) {
        yield* statements.attachDocument({
          qualificationPathId: pathId,
          documentId,
          position,
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      attachQuestion: Effect.fn('LearningContentRepository.attachQuestion')(function* (
        pathId,
        documentId,
        questionId,
      ) {
        yield* statements.attachQuestion({
          qualificationPathId: pathId,
          documentId,
          questionId,
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      createQuestion: Effect.fn('LearningContentRepository.createQuestion')(function* (
        question,
        changeKind,
      ) {
        yield* statements.addWrittenQuestion({
          id: question.id,
          documentId: question.documentId,
        })
        yield* statements.addInitialWrittenRevision({
          changeKind: Option.some(changeKind),
          id: question.revisionId,
          questionId: question.id,
          body: question.body,
          explanation: question.explanation,
        })

        for (const answer of question.answers) {
          yield* statements.addAnswer(answer)
        }

        yield* insertReferences({ writtenRevisionId: question.revisionId }, question.references)

        if (question.published) {
          yield* statements.publishWrittenRevision(question.revisionId)
        }

        yield* statements.makeCurrentWrittenRevision({
          id: question.id,
          currentRevisionId: Option.some(question.revisionId),
        })
        yield* statements.attachQuestion({
          qualificationPathId: question.qualificationPathId,
          documentId: question.documentId,
          questionId: question.id,
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      publishRevision: Effect.fn('LearningContentRepository.publishRevision')(function* (revision) {
        yield* statements.addWrittenRevision({
          id: revision.revisionId,
          questionId: revision.questionId,
          body: revision.body,
          explanation: revision.explanation,
          changeKind: revision.changeKind,
        })

        for (const answer of revision.answers) {
          yield* statements.addAnswer(answer)
        }

        yield* insertReferences({ writtenRevisionId: revision.revisionId }, revision.references)
        yield* statements.publishWrittenRevision(revision.revisionId)
        yield* statements.makeCurrentWrittenRevision({
          id: revision.questionId,
          currentRevisionId: Option.some(revision.revisionId),
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      addWrittenReference: Effect.fn('LearningContentRepository.addWrittenReference')(function* (
        revisionId,
        reference,
      ) {
        yield* statements.appendWrittenReference({
          revisionId,
          documentId: reference.documentId,
          address: reference.address,
          pdfPage: reference.page,
          kind: reference.kind,
          isCritical: reference.isCritical,
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      withdrawRevision: Effect.fn('LearningContentRepository.withdrawRevision')(function* (
        withdrawal,
      ) {
        yield* statements.withdrawWrittenRevision(withdrawal)
      }, InfrastructureError.wrap('LearningContentRepository')),
      createOralCategory: Effect.fn('LearningContentRepository.createOralCategory')(function* (
        category,
      ) {
        yield* statements.addOralCategory(category)
      }, InfrastructureError.wrap('LearningContentRepository')),
      createOralQuestion: Effect.fn('LearningContentRepository.createOralQuestion')(function* (
        question,
        changeKind,
      ) {
        yield* statements.addOralQuestion({
          id: question.id,
          categoryId: question.categoryId,
          categoryPosition: question.position,
        })
        yield* statements.addInitialOralRevision({
          changeKind,
          id: question.revisionId,
          questionId: question.id,
          body: question.body,
          answer: question.answer,
        })
        yield* insertReferences({ oralRevisionId: question.revisionId }, question.references)

        if (question.published) {
          yield* statements.publishOralRevision(question.revisionId)
        }

        yield* statements.makeCurrentOralRevision({
          id: question.id,
          currentRevisionId: Option.some(question.revisionId),
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      hasOralCategory: Effect.fn('LearningContentRepository.hasOralCategory')(function* (
        pathId,
        categoryId,
      ) {
        return Option.isSome(yield* statements.findOralCategory({ pathId, categoryId }))
      }, InfrastructureError.wrap('LearningContentRepository')),
      nextOralCategoryPosition: Effect.fn('LearningContentRepository.nextOralCategoryPosition')(
        function* (pathId) {
          const { position } = yield* statements.findNextOralCategoryPosition(pathId)

          return position
        },
        InfrastructureError.wrap('LearningContentRepository'),
      ),
      attachOralCategory: Effect.fn('LearningContentRepository.attachOralCategory')(function* (
        pathId,
        categoryId,
        position,
      ) {
        yield* statements.attachOralCategory({
          qualificationPathId: pathId,
          categoryId,
          position,
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      assignOralQuestion: Effect.fn('LearningContentRepository.assignOralQuestion')(function* (
        pathId,
        question,
      ) {
        yield* statements.assignOralQuestion({
          qualificationPathId: pathId,
          categoryId: question.categoryId,
          questionId: question.id,
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      linkOralQuestionToChamber: Effect.fn('LearningContentRepository.linkOralQuestionToChamber')(
        function* (link) {
          yield* statements.addRegionalLink({
            ...link,
            sourceKind: Option.some(link.sourceKind),
          })
        },
        InfrastructureError.wrap('LearningContentRepository'),
      ),
      editOralDraft: Effect.fn('LearningContentRepository.editOralDraft')(function* (edit) {
        yield* statements.editOralRevision(edit)
      }, InfrastructureError.wrap('LearningContentRepository')),
      publishOralRevision: Effect.fn('LearningContentRepository.publishOralRevision')(function* (
        revision,
      ) {
        yield* statements.addOralRevision({
          id: revision.revisionId,
          questionId: revision.questionId,
          body: revision.body,
          answer: revision.answer,
          changeKind: revision.changeKind,
        })
        yield* insertReferences({ oralRevisionId: revision.revisionId }, revision.references)
        yield* statements.publishOralRevision(revision.revisionId)
        yield* statements.makeCurrentOralRevision({
          id: revision.questionId,
          currentRevisionId: Option.some(revision.revisionId),
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      createKnowledgeCheck: Effect.fn('LearningContentRepository.createKnowledgeCheck')(function* (
        check,
      ) {
        const options = check.options.map((option, index) => ({
          id: option.id,
          knowledgeCheckRevisionId: check.revisionId,
          optionPosition: index + 1,
          text: option.text,
          isCorrect: option.isCorrect,
        }))

        yield* statements.addKnowledgeCheck({ id: check.id, questionId: check.questionId })
        yield* statements.addKnowledgeCheckRevision({
          id: check.revisionId,
          knowledgeCheckId: check.id,
          questionId: check.questionId,
          oralRevisionId: check.oralRevisionId,
          format: check.format,
          prompt: check.prompt,
          explanation: check.explanation,
        })

        if (Arr.isReadonlyArrayNonEmpty(options)) {
          yield* statements.addKnowledgeCheckOptions(options)
        }

        if (check.published) {
          yield* statements.publishKnowledgeCheckRevision(check.revisionId)
        }

        yield* statements.makeCurrentKnowledgeCheckRevision({
          id: check.id,
          currentRevisionId: Option.some(check.revisionId),
        })
      }, InfrastructureError.wrap('LearningContentRepository')),
      withdrawOralRevision: Effect.fn('LearningContentRepository.withdrawOralRevision')(function* (
        withdrawal,
      ) {
        yield* statements.withdrawOralRevision(withdrawal)
      }, InfrastructureError.wrap('LearningContentRepository')),
    })
  }),
)
