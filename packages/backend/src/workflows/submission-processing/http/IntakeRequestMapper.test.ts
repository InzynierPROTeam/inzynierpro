import { describe, expect, it } from '@effect/vitest'
import {
  ReportQuestionPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import { DateTime, Option, Schema } from 'effect'
import { uuid } from '~backend/modules/submissions/testing/SubmissionSamples.js'

import * as IntakeRequestMapper from './IntakeRequestMapper.js'

describe('IntakeRequestMapper', () => {
  it('reads what a report leaves empty as absent', () => {
    const payload = Schema.decodeSync(ReportQuestionPayload)({
      target: { kind: 'written_question', revisionId: uuid(13) },
      kind: 'wrong_answer',
      comment: null,
      location: 'written_session',
      locationId: null,
      clientVersion: 'test',
    })

    expect(IntakeRequestMapper.fromReportQuestionPayload(payload)).toEqual({
      ...payload,
      comment: Option.none(),
      locationId: Option.none(),
    })
  })

  it('gathers the context of a recalled set', () => {
    const payload = Schema.decodeSync(SubmitRecalledQuestionSetPayload)({
      submissionId: uuid(14),
      examSessionId: uuid(20),
      districtChamberId: null,
      examPart: 'oral',
      examDate: '2026-11-13T08:00:00.000Z',
      items: [{ text: 'Omów odbiór robót.', wordingCertainty: 'unsure', note: null }],
    })

    expect(IntakeRequestMapper.fromSubmitRecalledQuestionSetPayload(payload)).toEqual({
      submissionId: payload.submissionId,
      context: {
        examSessionId: payload.examSessionId,
        districtChamberId: Option.none(),
        examPart: 'oral',
        examDate: Option.some(DateTime.makeUnsafe('2026-11-13T08:00:00.000Z')),
      },
      items: [{ text: 'Omów odbiór robót.', wordingCertainty: 'unsure', note: Option.none() }],
    })
  })
})
