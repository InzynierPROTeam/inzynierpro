import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Schema } from 'effect'

export const OralExamDateValues = Schema.Struct({
  oralExamDate: Schema.String.check(
    Schema.makeFilter(Schema.is(UtcIsoDateTime), { message: 'Wybierz dzień egzaminu ustnego.' }),
  ),
})
