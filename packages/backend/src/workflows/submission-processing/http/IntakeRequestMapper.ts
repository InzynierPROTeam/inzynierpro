import type {
  ReportQuestionPayload,
  SubmitRecalledQuestionSetPayload,
} from '@inzpro/api-contracts/modules/submissions/requests'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'
import type {
  NewQuestionReport,
  NewRecalledQuestionSet,
} from '~backend/modules/submissions/public.js'

export const fromReportQuestionPayload = (payload: ReportQuestionPayload): NewQuestionReport => ({
  target: payload.target,
  kind: payload.kind,
  comment: Option.fromNullOr(payload.comment),
  location: payload.location,
  locationId: Option.fromNullOr(payload.locationId),
  clientVersion: payload.clientVersion,
})

export const fromSubmitRecalledQuestionSetPayload = (
  payload: SubmitRecalledQuestionSetPayload,
): NewRecalledQuestionSet => ({
  submissionId: payload.submissionId,
  context: {
    examSessionId: payload.examSessionId,
    districtChamberId: Option.fromNullOr(payload.districtChamberId),
    examPart: payload.examPart,
    examDate: Option.map(Option.fromNullOr(payload.examDate), utcIsoDateTimeToDateTimeUtc),
  },
  items: payload.items.map(item => ({
    text: item.text,
    wordingCertainty: item.wordingCertainty,
    note: Option.fromNullOr(item.note),
  })),
})
