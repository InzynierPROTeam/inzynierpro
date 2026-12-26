import { describe, expect, it } from '@effect/vitest'
import { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import { Option } from 'effect'
import {
  appSource,
  recallSource,
  reportSource,
} from '~backend/modules/editorial-work/testing/WorkItemSamples.js'

import * as SubmissionReferencePolicy from './SubmissionReferencePolicy.js'

describe('SubmissionReferencePolicy', () => {
  it('names a submission of every kind a work item can carry', () => {
    for (const { type, id } of [reportSource, recallSource, appSource]) {
      expect(SubmissionReferencePolicy.toSubmissionReference({ type, id })).toEqual({ type, id })
    }
  })

  it('carries the status and reply of a source to its submission', () => {
    const reply = Option.some(EditorReply.make('Poprawione.'))

    expect(
      SubmissionReferencePolicy.toSubmissionOutcome({
        source: reportSource,
        status: 'resolved',
        reply,
      }),
    ).toEqual({
      submission: { type: reportSource.type, id: reportSource.id },
      status: 'resolved',
      editorReply: reply,
    })
  })
})
