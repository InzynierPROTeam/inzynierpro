import { describe, expect, it } from '@effect/vitest'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  emptyExamSection,
  examDocumentOutsidePath,
  examSharedDocument,
  examThresholdOutOfRange,
  noExamSections,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import {
  ExamBlueprintId,
  ExamBlueprintVersion,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  firstExamBlueprintVersion,
  noExamBlueprint,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Option, Schema } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import * as ExamBlueprintPolicy from './ExamBlueprintPolicy.js'

const law = ReferenceDocumentId.make(AttemptFixtures.uuid(1))
const conditions = ReferenceDocumentId.make(AttemptFixtures.uuid(2))
const bothDocuments = [law, conditions]

const section = (questionCount: number, documentIds = [law]) => ({
  name: ExamSectionName.make('Section'),
  questionCount: QuestionCount.make(questionCount),
  documentIds,
})

const draft = (passThreshold: number, sections = [section(5), section(5, [conditions])]) => ({
  durationMinutes: ExamDurationMinutes.make(10),
  passThreshold: QuestionCount.make(passThreshold),
  sections,
})

const blueprint = {
  id: ExamBlueprintId.make(AttemptFixtures.uuid(3)),
  version: firstExamBlueprintVersion,
  durationMinutes: ExamDurationMinutes.make(10),
  passThreshold: QuestionCount.make(6),
  sections: [1, 2].map(position => ({
    position: ExamSectionPosition.make(position),
    name: ExamSectionName.make('Section'),
    questionCount: QuestionCount.make(5),
    documents: [],
  })),
}

const available = (...counts: ReadonlyArray<number>) =>
  counts.map((count, index) => ({
    position: ExamSectionPosition.make(index + 1),
    availableQuestionCount: QuestionCount.make(count),
  }))

const Count = Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 20 }))

const Sections = Schema.NonEmptyArray(Schema.Struct({ drawn: Count, available: Count }))

const sectionDocument = (index: number) =>
  ReferenceDocumentId.make(AttemptFixtures.uuid(100 + index))

describe('ExamBlueprintPolicy', () => {
  it.prop(
    'accepts exactly the thresholds that the questions of the sections can reach',
    [Sections, Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 500 }))],
    ([sections, passThreshold]) => {
      const drawn = sections.map((entry, index) => section(entry.drawn, [sectionDocument(index)]))
      const total = sections.reduce((sum, entry) => sum + entry.drawn, 0)
      const documents = sections.map((_, index) => sectionDocument(index))

      expect(ExamBlueprintPolicy.questionCountOf(drawn)).toBe(total)
      expect(ExamBlueprintPolicy.violationOf(draft(passThreshold, drawn), [documents])).toEqual(
        passThreshold >= 1 && passThreshold <= total
          ? Option.none()
          : Option.some(examThresholdOutOfRange),
      )
    },
  )

  it.prop(
    'withholds the exam exactly when some section has fewer questions than it draws',
    [Sections],
    ([sections]) => {
      const assigned = {
        ...blueprint,
        sections: sections.map((entry, index) => ({
          position: ExamSectionPosition.make(index + 1),
          name: ExamSectionName.make('Section'),
          questionCount: QuestionCount.make(entry.drawn),
          documents: [],
        })),
      }

      const reason = ExamBlueprintPolicy.unavailableReasonOf(
        Option.some(assigned),
        available(...sections.map(entry => entry.available)),
      )

      expect(reason).toEqual(
        sections.some(entry => entry.available < entry.drawn)
          ? Option.some(tooFewExamQuestions)
          : Option.none(),
      )
    },
  )

  it.each([
    { threshold: 1, verdict: Option.none() },
    { threshold: 10, verdict: Option.none() },
    { threshold: 0, verdict: Option.some(examThresholdOutOfRange) },
    { threshold: 11, verdict: Option.some(examThresholdOutOfRange) },
  ])('accepts a threshold of $threshold in ten questions only when reachable', entry => {
    expect(ExamBlueprintPolicy.violationOf(draft(entry.threshold), [bothDocuments])).toEqual(
      entry.verdict,
    )
  })

  it.each([
    { flaw: 'no sections', sections: [], violation: noExamSections },
    { flaw: 'a section of no questions', sections: [section(0)], violation: emptyExamSection },
    { flaw: 'a section of no document', sections: [section(1, [])], violation: emptyExamSection },
    {
      flaw: 'a document in two sections',
      sections: [section(1), section(1, bothDocuments)],
      violation: examSharedDocument,
    },
  ])('refuses a version with $flaw', ({ sections, violation }) => {
    expect(ExamBlueprintPolicy.violationOf(draft(1, sections), [bothDocuments])).toEqual(
      Option.some(violation),
    )
  })

  it('refuses a document missing from any assigned path', () => {
    expect(ExamBlueprintPolicy.violationOf(draft(6), [bothDocuments, [law]])).toEqual(
      Option.some(examDocumentOutsidePath),
    )
  })

  it.each([
    { state: 'no blueprint', assigned: Option.none(), counts: [], reason: noExamBlueprint },
    {
      state: 'a section short of questions',
      assigned: Option.some(blueprint),
      counts: [8, 4],
      reason: tooFewExamQuestions,
    },
  ])('makes the exam unavailable with $state', ({ assigned, counts, reason }) => {
    expect(ExamBlueprintPolicy.unavailableReasonOf(assigned, available(...counts))).toEqual(
      Option.some(reason),
    )
  })

  it('offers the exam when every section has the questions it draws', () => {
    expect(
      ExamBlueprintPolicy.unavailableReasonOf(Option.some(blueprint), available(5, 8)),
    ).toEqual(Option.none())
    expect(ExamBlueprintPolicy.questionCountOf(blueprint.sections)).toBe(10)
  })
})

describe('the draft of a published blueprint', () => {
  it('names the documents of each section', () => {
    const durationMinutes = ExamDurationMinutes.make(10)
    const passThreshold = QuestionCount.make(1)
    const name = ExamSectionName.make('Law')
    const questionCount = QuestionCount.make(2)
    const id = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000002')

    expect(
      ExamBlueprintPolicy.draftOf({
        id: ExamBlueprintId.make('0198a000-0000-7000-8000-000000000001'),
        version: ExamBlueprintVersion.make(1),
        durationMinutes,
        passThreshold,
        sections: [
          {
            position: ExamSectionPosition.make(1),
            name,
            questionCount,
            documents: [{ id, title: 'Law' }],
          },
        ],
      }),
    ).toEqual({
      durationMinutes,
      passThreshold,
      sections: [{ name, questionCount, documentIds: [id] }],
    })
  })
})
