import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { useSyncExternalStore } from 'react'
import {
  EXAM_FEEDBACK_PROMPT_DISMISSED_EVENT_NAME,
  examFeedbackPromptStore,
} from '~platform/features/start/stores'

const subscribe = (callback: () => void) => {
  window.addEventListener(EXAM_FEEDBACK_PROMPT_DISMISSED_EVENT_NAME, callback)

  return () => window.removeEventListener(EXAM_FEEDBACK_PROMPT_DISMISSED_EVENT_NAME, callback)
}

export const useExamFeedbackPromptDismissed = (
  userId: UserId,
  examSessionId: ExamSessionId,
  examPart: ExamPart,
) => {
  const read = () => examFeedbackPromptStore.get(userId, examSessionId, examPart)

  return useSyncExternalStore(subscribe, read, read)
}
