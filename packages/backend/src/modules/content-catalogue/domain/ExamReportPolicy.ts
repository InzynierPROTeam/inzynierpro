import {
  type ExamReportBand,
  ExamReportCount,
  highReports,
  mediumReports,
  singleReport,
  unobservedReports,
} from '@inzpro/domain/modules/learning-content/regional-question-link'

const highThreshold = 5

const bandOf = (total: number): typeof ExamReportBand.Type => {
  if (total === 0) {
    return unobservedReports
  }

  if (total === 1) {
    return singleReport
  }

  return total >= highThreshold ? highReports : mediumReports
}

export type ExamReportCounts = {
  readonly historical: number
  readonly confirmed: number
  readonly official: number
}

export const summarizeReports = ({ historical, confirmed, official }: ExamReportCounts) => ({
  historical: ExamReportCount.make(historical),
  confirmed: ExamReportCount.make(confirmed),
  official: ExamReportCount.make(official),
  total: ExamReportCount.make(historical + confirmed),
  band: bandOf(historical + confirmed),
})
