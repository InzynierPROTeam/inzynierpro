// @vitest-environment jsdom
import { StudySessionEnded } from '@inzpro/api-contracts/modules/learning/errors'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { QuestionAnswerId } from '@inzpro/domain/modules/learning-content/question-answer'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  SessionQuestionPosition,
  StudySessionId,
} from '@inzpro/domain/modules/learning/study-session'
import { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Toaster } from '@inzpro/ui/components/toast'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Schema } from 'effect'
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { useSubmitOralSelfAssessmentMutation } from '~platform/features/oralSession/hooks/useSubmitOralSelfAssessmentMutation'

import { useSubmitSessionAnswerMutation } from './useSubmitSessionAnswerMutation'

const userId = UserId.make('10000000-0000-7000-8000-000000000001')

const params = {
  qualificationPathId: QualificationPathId.make('10000000-0000-7000-8000-000000000002'),
  sessionId: StudySessionId.make('10000000-0000-7000-8000-000000000003'),
  position: SessionQuestionPosition.make(1),
}

afterEach(() => vi.unstubAllGlobals())

const WrittenAnswer = () => {
  const { mutate } = useSubmitSessionAnswerMutation(userId)

  React.useEffect(() => {
    mutate({
      params,
      payload: {
        questionRevisionId: QuestionRevisionId.make('10000000-0000-7000-8000-000000000006'),
        answerId: QuestionAnswerId.make('10000000-0000-7000-8000-000000000004'),
      },
    })
  }, [mutate])

  return null
}

const OralAssessment = () => {
  const { mutate } = useSubmitOralSelfAssessmentMutation(userId)

  React.useEffect(() => {
    mutate({
      params: { ...params, sessionId: OralStudySessionId.make(params.sessionId) },
      payload: {
        oralRevisionId: OralRevisionId.make('10000000-0000-7000-8000-000000000005'),
        selfAssessment: 'easy',
      },
    })
  }, [mutate])

  return null
}

it.each([WrittenAnswer, OralAssessment])(
  'explains that the session ended elsewhere (%o)',
  async Submit => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('fetch', () =>
      Promise.resolve(
        Response.json(
          Schema.encodeSync(StudySessionEnded)(
            new StudySessionEnded({ type: 'study_session_ended', message: 'Ended' }),
          ),
          { status: 409 },
        ),
      ),
    )
    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)

    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <Toaster>
            <Submit />
          </Toaster>
        </QueryClientProvider>,
      ),
    )

    await vi.waitFor(() =>
      expect(document.body.textContent).toContain('Ta sesja już się zakończyła.'),
    )
    await act(async () => root.unmount())
    client.clear()
    document.body.replaceChildren()
  },
)
