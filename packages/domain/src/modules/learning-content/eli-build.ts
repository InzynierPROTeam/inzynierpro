import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const EliBuildId = Uuid.pipe(Schema.brand('EliBuildId'))

export type EliBuildId = typeof EliBuildId.Type

export const numberingGap = 'numbering_gap'
export const emptyUnit = 'empty_unit'
export const articleCountMismatch = 'article_count_mismatch'

export const eliBuildWarningKinds = [numberingGap, emptyUnit, articleCountMismatch] as const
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
