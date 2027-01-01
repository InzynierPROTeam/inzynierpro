import { Schema } from 'effect'

export const recollectionRegionalSource = 'recollection'
export const officialRegionalSource = 'official'

export const regionalSourceKindValues = [
  recollectionRegionalSource,
  officialRegionalSource,
] as const

export const RegionalSourceKind = Schema.Literals(regionalSourceKindValues)

export type RegionalSourceKind = typeof RegionalSourceKind.Type

export const unobservedReports = 'unobserved'
export const singleReport = 'single'
export const mediumReports = 'medium'
export const highReports = 'high'
export const reportBands = [unobservedReports, singleReport, mediumReports, highReports] as const
export const ExamReportBand = Schema.Literals(reportBands)

export const ExamReportCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('ExamReportCount'),
)
