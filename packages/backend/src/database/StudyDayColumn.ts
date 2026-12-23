import { formatWarsawIsoDate, warsawStartOfDay } from '@inzpro/utils/date'
import { Schema, SchemaTransformation } from 'effect'

export const studyDayColumn = Schema.String.pipe(
  Schema.decodeTo(
    Schema.DateTimeUtc,
    SchemaTransformation.transform({
      decode: warsawStartOfDay,
      encode: formatWarsawIsoDate,
    }),
  ),
)
