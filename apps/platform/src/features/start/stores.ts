import { persistentCookieMaxAge } from '@inzpro/browser-utils/cookie'
import { appNameKebabCase } from '@inzpro/config/app'
import { getCookie, setCookie } from '@inzpro/react-utils/tanstack-start/cookies'

const dismissedKey = `${appNameKebabCase}.mobile-app-banner-dismissed`
export const MOBILE_APP_BANNER_DISMISSED_EVENT_NAME = 'mobile_app_banner_dismissed_update'

export const mobileAppBannerStore = {
  get: () => getCookie(dismissedKey) === String(true),
  dismiss: () => {
    setCookie(dismissedKey, String(true), { maxAge: persistentCookieMaxAge })
    window.dispatchEvent(new Event(MOBILE_APP_BANNER_DISMISSED_EVENT_NAME))
  },
}
