import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { QuestionCount } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamDurationMinutes,
  ExamSectionName,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Effect, Option } from 'effect'
import {
  addExamDocument,
  addExamQuestion,
  attachExamQuestion,
  examlessConfiguration,
  examRuntime,
  otherExamConfiguration,
  pathOf,
  publishBlueprintVersion,
  publishExam,
  takeQuestionOffPaths,
  withdrawExamQuestion,
} from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { ExamBlueprintReader } from '../../application/ports/ExamBlueprintReader.js'

integration('SqlExamBlueprintReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('gives a path the latest version of its blueprint, documents by title', () =>
      Effect.gen(function* () {
        const examBlueprintReader = yield* ExamBlueprintReader
        const exam = yield* publishExam({ sections: [{ drawn: 1 }], passThreshold: 1 })
        const { documentId } = exam.sections[0]!
        const laterDocumentId = yield* addExamDocument(exam.pathId)
        const first = yield* examBlueprintReader.assignedTo(exam.pathId)

        const section = {
          name: ExamSectionName.make('Renamed'),
          questionCount: QuestionCount.make(1),
          documentIds: [laterDocumentId, documentId],
        }

        const version = yield* publishBlueprintVersion(exam.blueprintId, {
          durationMinutes: ExamDurationMinutes.make(20),
          passThreshold: QuestionCount.make(1),
          sections: [section],
        })

        const titled = (id: string) => ({ id, title: `Exam document ${id}` })

        expect(Option.getOrThrow(first)).toMatchObject({
          version: exam.version,
          durationMinutes: 10,
        })
        expect(yield* examBlueprintReader.assignedTo(exam.pathId)).toEqual(
          Option.some({
            id: exam.blueprintId,
            version,
            durationMinutes: 20,
            passThreshold: 1,
            sections: [
              {
                position: 1,
                name: 'Renamed',
                questionCount: 1,
                documents: [titled(documentId), titled(laterDocumentId)],
              },
            ],
          }),
        )
      }),
    )

    it.effect('gives nothing to a path without a blueprint', () =>
      Effect.gen(function* () {
        const examBlueprintReader = yield* ExamBlueprintReader

        expect(yield* examBlueprintReader.assignedTo(yield* pathOf(examlessConfiguration))).toEqual(
          Option.none(),
        )
      }),
    )

    it.effect('counts and lists only the published questions that still stand', () =>
      Effect.gen(function* () {
        const examBlueprintReader = yield* ExamBlueprintReader

        const exam = yield* publishExam({
          sections: [
            { drawn: 1, eligible: 4 },
            { drawn: 1, eligible: 0 },
          ],
          passThreshold: 1,
        })

        const { documentId, questions } = exam.sections[0]!
        const [withdrawn, moved, ...standing] = questions
        const { userId } = yield* signedInVisitor
        const otherPathId = yield* pathOf(otherExamConfiguration)

        yield* addExamQuestion(exam.pathId, documentId, { published: false })
        yield* withdrawExamQuestion(withdrawn!.revisionId)
        yield* takeQuestionOffPaths({ id: moved!.id, documentId }, userId)
        yield* attachExamQuestion(otherPathId, documentId, moved!.id)

        const blueprint = {
          userId,
          pathId: exam.pathId,
          blueprintId: exam.blueprintId,
          version: exam.version,
        }

        expect(yield* examBlueprintReader.availability(blueprint)).toEqual([
          { position: 1, availableQuestionCount: 2 },
          { position: 2, availableQuestionCount: 0 },
        ])
        expect(yield* examBlueprintReader.candidates(blueprint)).toEqual(
          standing
            .toSorted((left, right) => left.id.localeCompare(right.id))
            .map(question => ({
              section: 1,
              questionId: question.id,
              questionRevisionId: question.revisionId,
            })),
        )
      }),
    )

    it.effect('lists the answers of each revision in the order they were written', () =>
      Effect.gen(function* () {
        const examBlueprintReader = yield* ExamBlueprintReader
        const exam = yield* publishExam({ sections: [{ drawn: 2 }], passThreshold: 1 })
        const { questions } = exam.sections[0]!

        const answers = yield* examBlueprintReader.answerIds(
          questions.map(question => question.revisionId),
        )

        expect(answers).toEqual(
          questions.flatMap(question =>
            question.answers.map(answer => ({
              questionRevisionId: question.revisionId,
              answerId: answer.id,
            })),
          ),
        )
        expect(yield* examBlueprintReader.answerIds([])).toEqual([])
      }),
    )

    it.effect('lists every blueprint with its latest version, paths and what a path can draw', () =>
      Effect.gen(function* () {
        const examBlueprintReader = yield* ExamBlueprintReader

        const exam = yield* publishExam({
          sections: [{ drawn: 1, eligible: 3 }],
          passThreshold: 1,
        })

        const { documentId } = exam.sections[0]!
        const managed = yield* examBlueprintReader.managed(exam.blueprintId)
        const firstPage = yield* examBlueprintReader.managedPage({ limit: PageLimit.make(1) })
        const onPath = yield* examBlueprintReader.scopeDocuments([exam.pathId])

        expect(managed).toMatchObject(
          Option.some({ version: exam.version, pathIds: [exam.pathId] }),
        )
        expect(firstPage.data).toHaveLength(1)
        expect(firstPage.meta.total).toBeGreaterThanOrEqual(1)
        expect(onPath.map(document => document.documentId)).toContain(documentId)
        expect(
          yield* examBlueprintReader.pathAvailability({
            pathId: exam.pathId,
            blueprintId: exam.blueprintId,
            version: exam.version,
          }),
        ).toEqual([{ position: 1, availableQuestionCount: 3 }])
      }),
    )
  })
})
