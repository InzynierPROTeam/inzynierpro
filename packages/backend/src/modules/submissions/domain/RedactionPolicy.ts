import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
} from '@inzpro/domain/modules/submissions/submission'
import {
  redactionFieldComment,
  redactionFieldText,
  type WorkSource,
} from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Duration } from 'effect'

import type { SubmissionField } from './Submission.js'

export const redactionRetention = Duration.days(30)

export const redactionExpiry = (redactedAt: DateTime.Utc) =>
  DateTime.addDuration(redactedAt, redactionRetention)

export const isRedactable = (type: WorkSource, { field, position }: SubmissionField) => {
  switch (type) {
    case questionReportSubmission: {
      return position === 0 && field === redactionFieldComment
    }

    case appReportSubmission: {
      return position === 0 && field === redactionFieldText
    }

    case recalledQuestionSetSubmission: {
      return position > 0 && field !== redactionFieldComment
    }
  }
}
