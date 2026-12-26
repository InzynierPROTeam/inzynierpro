import { expect, it } from '@effect/vitest'
import { Option } from 'effect'

import {
  appReport,
  createdAt,
  examSession,
  questionReport,
  recalledSet,
} from '../testing/SubmissionSamples.js'
import * as SharedResponseMapper from './SharedResponseMapper.js'

const sentAt = '2026-11-13T08:00:00.000Z'

it('answers a report on a question with nulls for what is missing', () => {
  const dto = SharedResponseMapper.toQuestionReportSubmissionResponse({
    report: questionReport,
    questionText: Option.none(),
  })

  expect(dto).toEqual({
    type: 'question_report',
    id: questionReport.id,
    qualificationPathId: questionReport.qualificationPathId,
    kind: 'wrong_answer',
    question: { ...questionReport.target, text: null },
    comment: null,
    location: 'written_session',
    status: 'received',
    editorReply: null,
    createdAt: sentAt,
  })
})

it('answers a recalled set with its session, chamber and items', () => {
  const dto = SharedResponseMapper.toRecalledQuestionSetSubmissionResponse({
    set: { ...recalledSet, context: { ...recalledSet.context, examDate: Option.some(createdAt) } },
    examSession,
    districtChamber: Option.none(),
  })

  expect(dto).toEqual({
    type: 'recalled_question_set',
    id: recalledSet.id,
    qualificationPathId: recalledSet.qualificationPathId,
    examSession: { id: examSession.id, name: examSession.name },
    districtChamber: null,
    examPart: 'oral',
    examDate: sentAt,
    items: [{ text: 'Omów odbiór robót.', wordingCertainty: 'unsure', note: null }],
    status: 'received',
    editorReply: null,
    createdAt: sentAt,
  })
})

it('answers an app report', () => {
  expect(SharedResponseMapper.toAppReportSubmissionResponse(appReport)).toEqual({
    type: 'app_report',
    id: appReport.id,
    category: 'bug',
    text: appReport.text,
    pageUrl: appReport.pageUrl,
    status: 'received',
    editorReply: null,
    createdAt: sentAt,
  })
})
