import { DateTime, Option, Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const listedEliAmendments = 'listed'
export const discoverEliAmendments = 'by_date'

export const EliArticleDesignation = Schema.String.check(Schema.isPattern(/^[1-9][0-9]*[a-z]*$/u))

export const EliStateDate = Schema.String.check(
  Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u),
  Schema.makeFilter(value =>
    Option.exists(DateTime.make(value), date => DateTime.formatIsoDateUtc(date) === value),
  ),
)

export const EliBuildId = Uuid.pipe(Schema.brand('EliBuildId'))

export type EliBuildId = typeof EliBuildId.Type

export const numberingGap = 'numbering_gap'
export const emptyUnit = 'empty_unit'
export const articleCountMismatch = 'article_count_mismatch'

export const amendmentUnresolved = 'amendment_unresolved'

export const EliAmendmentWarningReason = Schema.Literals([
  'baseHtmlUnavailable',
  'stateDateBeforeBase',
  'uncertainEffectiveDate',
  'amendmentBeforeBase',
  'articleUnidentified',
  'articleUnavailable',
])

export type EliAmendmentWarningReason = typeof EliAmendmentWarningReason.Type

export const eliBuildWarningKinds = [
  numberingGap,
  emptyUnit,
  articleCountMismatch,
  amendmentUnresolved,
] as const

export const EliBuildWarningKind = Schema.Literals(eliBuildWarningKinds)

export const eliBuildQueued = 'queued'
export const eliBuildSucceeded = 'succeeded'
export const eliBuildFailed = 'failed'

export const EliUnitCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('EliUnitCount'),
)

export type EliUnitCount = typeof EliUnitCount.Type

export const EliArticleCount = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('EliArticleCount'),
)

export type EliArticleCount = typeof EliArticleCount.Type

export const EliWarningIndex = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)).pipe(
  Schema.brand('EliWarningIndex'),
)

export type EliWarningIndex = typeof EliWarningIndex.Type
