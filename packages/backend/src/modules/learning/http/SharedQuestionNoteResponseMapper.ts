import type { QuestionNote as QuestionNoteResponse } from '@inzpro/api-contracts/modules/learning/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'

import type { QuestionNote } from '../domain/QuestionNote.js'

export const toResponse = ({ updatedAt, ...note }: QuestionNote): QuestionNoteResponse => ({
  ...note,
  updatedAt: dateTimeUtcToUtcIsoDateTime(updatedAt),
})
