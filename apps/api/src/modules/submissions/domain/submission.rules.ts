import {
  SubmissionResolution,
  type SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Option, Schema } from 'effect'

export const resolutionOfStatusChange = (
  previousStatus: SubmissionStatus,
  status: SubmissionStatus,
): Option.Option<SubmissionResolution> =>
  status !== previousStatus && Schema.is(SubmissionResolution)(status)
    ? Option.some(status)
    : Option.none()
