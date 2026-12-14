import { persistentCookieMaxAge } from '@inzpro/browser-utils/cookie'
import { appNameKebabCase } from '@inzpro/config/app'
import { getCookie, setCookie } from '@inzpro/react-utils/tanstack-start/cookies'

const answerVisibleKey = `${appNameKebabCase}.oral-answer-visible`
export const ORAL_ANSWER_VISIBILITY_EVENT_NAME = 'oral_answer_visibility_update'

export const oralAnswerVisibilityStore = {
  get: () => getCookie(answerVisibleKey) === String(true),
  set: (visible: boolean) => {
    setCookie(answerVisibleKey, String(visible), { maxAge: persistentCookieMaxAge })
    window.dispatchEvent(new Event(ORAL_ANSWER_VISIBILITY_EVENT_NAME))
  },
}

const scaleExplainedKey = `${appNameKebabCase}.oral-difficulty-scale-explained`
export const ORAL_SCALE_EXPLAINED_EVENT_NAME = 'oral_difficulty_scale_explained_update'

export const oralScaleExplainedStore = {
  get: () => getCookie(scaleExplainedKey) === String(true),
  markExplained: () => {
    setCookie(scaleExplainedKey, String(true), { maxAge: persistentCookieMaxAge })
    window.dispatchEvent(new Event(ORAL_SCALE_EXPLAINED_EVENT_NAME))
  },
}
