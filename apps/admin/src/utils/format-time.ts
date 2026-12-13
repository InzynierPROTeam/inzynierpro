import type { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { formatDateTime } from '@inzpro/utils/date'
import { getLocale } from '~admin/paraglide/runtime.js'

export const formatTime = (date: UtcIsoDateTime) =>
  formatDateTime(date, { dateStyle: 'medium', timeStyle: 'short' }, getLocale())
