import { appNameKebabCase } from '@inzpro/config/app'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { getCookie, setCookie } from '@inzpro/react-utils/tanstack-start/cookies'
import { Duration } from 'effect'

const dismissedKey = `${appNameKebabCase}.mobile-app-banner-dismissed`
export const MOBILE_APP_BANNER_DISMISSED_EVENT_NAME = 'mobile_app_banner_dismissed_update'

export const mobileAppBannerStore = {
  get: () => getCookie(dismissedKey) === 'true',
  dismiss: () => {
    setCookie(dismissedKey, 'true', { maxAge: Duration.days(365) })
    window.dispatchEvent(new Event(MOBILE_APP_BANNER_DISMISSED_EVENT_NAME))
  },
}

const examFeedbackPromptKey = (userId: UserId, examSessionId: ExamSessionId, examPart: ExamPart) =>
  `${appNameKebabCase}.exam-feedback-prompt-dismissed.${userId}.${examSessionId}.${examPart}`

export const EXAM_FEEDBACK_PROMPT_DISMISSED_EVENT_NAME = 'exam_feedback_prompt_dismissed_update'

export const examFeedbackPromptStore = {
  get: (userId: UserId, examSessionId: ExamSessionId, examPart: ExamPart) =>
    getCookie(examFeedbackPromptKey(userId, examSessionId, examPart)) === 'true',
  dismiss: (userId: UserId, examSessionId: ExamSessionId, examPart: ExamPart) => {
    setCookie(examFeedbackPromptKey(userId, examSessionId, examPart), 'true', {
      maxAge: Duration.days(365),
    })
    window.dispatchEvent(new Event(EXAM_FEEDBACK_PROMPT_DISMISSED_EVENT_NAME))
  },
}
