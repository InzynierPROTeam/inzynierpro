import { expect } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import { RichContent, richContentNode } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Schema } from 'effect'
import * as Learners from '~backend/modules/preparation/testing/Learners.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { contentRuleStatements } from '~backend/testing/ContentRuleStatements.js'
import {
  addExamDocument,
  addExamQuestion,
  examConfiguration,
  pathOf,
} from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import { OralQuestionDrafts } from '../application/oral/OralQuestionDrafts.js'
import { EditorialReader } from '../application/ports/EditorialReader.js'
import * as SqlEditorialReader from '../infrastructure/persistence/SqlEditorialReader.js'
import * as Editors from './Editors.js'
import * as QuestionDrivers from './QuestionDrivers.js'

const subjects = SqlEditorialReader.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

const image = {
  type: richContentNode.image,
  attrs: {
    assetId: ContentAssetId.make('60000000-0000-7000-8000-0000000000fe'),
    alt: 'Schemat',
    caption: null,
  },
}

const illustrated = Schema.decodeSync(RichContent)({
  version: Editors.oralContent('Tekst').body.version,
  doc: { type: 'doc', content: [image] },
})

const oralWorld = Effect.gen(function* () {
  const editor = yield* Editors.editor
  const categoryId = yield* Editors.oralCategoryOn(yield* pathOf(examConfiguration))
  const question = yield* QuestionDrivers.oralDraft(editor.client, categoryId)

  return { editor, question }
})

integration('the rules of question editing', shared => {
  shared.layer(subjects)(it => {
    it.effect('checks the images of a saved oral answer and indexes its new text', () =>
      Effect.gen(function* () {
        const editorialReader = yield* EditorialReader
        const { editor, question } = yield* oralWorld
        const { questionId, revisionId, version } = question
        const content = Editors.oralContent(`Nowe brzmienie ${questionId}`)

        const save = (answer: typeof content.answer) =>
          editor.client.OralQuestionEditing.SaveOralDraft({
            params: { questionId, revisionId },
            payload: { version, ...content, answer },
          })

        const refused = yield* Effect.flip(save(illustrated))

        const saved = yield* save(content.answer)

        yield* question.verify(saved.version, Editors.expertCheck)
        yield* question.publish(saved.version)

        const found = yield* editorialReader.search({ search: `brzmienie ${questionId}` })

        expect(refused._tag).toBe('QuestionImageUnknown')
        expect(found.data).toMatchObject([{ id: questionId }])
      }),
    )

    it.effect('publishes only with the publishing permission', () =>
      Effect.gen(function* () {
        const { editor, question } = yield* oralWorld
        const { documentId } = yield* Editors.pathWithDocument
        const written = yield* QuestionDrivers.writtenDraft(editor.client, documentId)

        const limited = yield* staffVisitor({
          role: staffRole,
          permissions: [contentEditPermission],
        })

        yield* question.verify(question.version, Editors.expertCheck)
        yield* written.verify(written.version, Editors.expertCheck)

        const refusals = [
          yield* Effect.flip(
            limited.client.OralDrafts.PublishOralDraft({
              params: { questionId: question.questionId, revisionId: question.revisionId },
              payload: { version: question.version, changeKind: null },
            }),
          ),
          yield* Effect.flip(
            limited.client.WrittenDrafts.PublishWrittenDraft({
              params: { questionId: written.questionId, revisionId: written.revisionId },
              payload: { version: written.version, changeKind: null },
            }),
          ),
        ]

        expect(refusals.map(refusal => refusal._tag)).toEqual([
          'StaffPermissionRequired',
          'StaffPermissionRequired',
        ])
      }),
    )

    it.effect('keeps the order of answers and options in a new draft', () =>
      Effect.gen(function* () {
        const { editor, question } = yield* oralWorld
        const { client } = editor
        const { documentId } = yield* Editors.pathWithDocument
        const written = yield* QuestionDrivers.writtenDraft(client, documentId)
        const { questionId } = question

        for (const draft of [written, question]) {
          yield* draft.verify(draft.version, Editors.expertCheck)
          yield* draft.publish(draft.version)
        }

        const texts = ['Pierwsza', 'Druga', 'Trzecia', 'Czwarta']

        const check = yield* client.KnowledgeCheckDrafts.CreateKnowledgeCheck({
          params: { questionId },
          payload: {
            format: 'multiple_choice',
            prompt: 'Które?',
            options: texts.map((text, index) => ({ text, isCorrect: index === 0 })),
            explanation: Editors.oralContent('Wyjaśnienie.').body,
          },
        })

        yield* client.KnowledgeCheckDrafts.PublishKnowledgeCheckDraft({
          params: { questionId, checkId: check.checkId, revisionId: check.revisionId },
          payload: { version: check.version, oralRevisionId: question.revisionId },
        })
        yield* client.KnowledgeCheckDrafts.OpenKnowledgeCheckDraft({
          params: { questionId, checkId: check.checkId },
        })

        const listed = yield* client.KnowledgeCheckCatalogue.ListOralKnowledgeChecks({
          params: { questionId },
          query: {},
        })

        const opened = yield* written.open

        const copied = yield* client.WrittenCatalogue.GetWrittenRevision({
          params: { questionId: written.questionId, revisionId: opened.revisionId },
        })

        expect(listed.data[0]!.draft!.options.map(option => option.text)).toEqual(texts)
        expect(copied.answers.map(answer => answer.text)).toEqual(['A', 'B', 'C'])
      }),
    )

    it.effect('keeps learner coverage when a question leaves a path', () =>
      Effect.gen(function* () {
        const statements = yield* contentRuleStatements
        const { client } = yield* Editors.editor
        const { userId, pathId } = yield* Learners.onboardedLearner()
        const documentId = yield* addExamDocument(pathId)
        const question = yield* addExamQuestion(pathId, documentId)
        const target = { userId, pathId, questionId: question.id }

        yield* statements.addCoverage({ ...target, revisionId: question.revisionId })
        yield* client.WrittenQuestionEditing.SetWrittenQuestionPaths({
          params: { questionId: question.id },
          payload: { pathIds: [] },
        })

        expect(yield* statements.findCoverage(target)).toEqual([
          { questionRevisionId: question.revisionId },
        ])
      }),
    )

    it.effect('lets one of two concurrent opens write the draft the other resumes', () =>
      Effect.gen(function* () {
        const oralQuestionDrafts = yield* OralQuestionDrafts
        const transaction = yield* Transaction
        const { editor, question } = yield* oralWorld

        yield* question.verify(question.version, Editors.expertCheck)
        yield* question.publish(question.version)

        const open = oralQuestionDrafts.open(editor.userId, question.questionId)
        const [first, second] = yield* overlap(open, transaction.run(open))

        expect(second).toEqual(first)
        expect(first.revisionId).not.toBe(question.revisionId)
      }),
    )
  })
})
