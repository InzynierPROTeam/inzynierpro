import { describe, expect, it } from '@effect/vitest'
import {
  QuestionCount,
  ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import {
  ExamBlueprintId,
  ExamDurationMinutes,
  ExamSectionName,
  ExamSectionPosition,
  firstExamBlueprintVersion,
  noExamBlueprint,
  tooFewExamQuestions,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { Option } from 'effect'

import * as AttemptFixtures from '../testing/AttemptFixtures.js'
import {
  emptyExamSection,
  examDocumentOutsidePath,
  examSharedDocument,
  examThresholdOutOfRange,
  noExamSections,
} from './ExamBlueprint.js'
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

describe('ExamBlueprintPolicy', () => {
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
