import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const AppReportId = Uuid.pipe(Schema.brand('AppReportId'))

export type AppReportId = typeof AppReportId.Type

export const bugAppReport = 'bug'
export const ideaAppReport = 'idea'
export const otherAppReport = 'other'

export const appReportCategoryValues = [bugAppReport, ideaAppReport, otherAppReport] as const

export const AppReportCategory = Schema.Literals(appReportCategoryValues)

export type AppReportCategory = typeof AppReportCategory.Type

export const appReportTextMaxLength = 2000

export const AppReportText = Schema.String.check(
  Schema.isMaxLength(appReportTextMaxLength),
  Schema.isPattern(/\S/),
).pipe(Schema.brand('AppReportText'))

export type AppReportText = typeof AppReportText.Type

const maxAppReportPageUrlLength = 2048

export const AppReportPageUrl = Schema.String.check(
  Schema.isMaxLength(maxAppReportPageUrlLength),
  Schema.isPattern(/^https?:\/\/\S+$/),
  Schema.makeFilter(value => URL.canParse(value)),
).pipe(Schema.brand('AppReportPageUrl'))

export type AppReportPageUrl = typeof AppReportPageUrl.Type
