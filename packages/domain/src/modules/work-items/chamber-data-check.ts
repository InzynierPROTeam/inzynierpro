import { Schema } from 'effect'

export const staleContactsReason = 'stale_contacts'
export const unconfirmedDatesReason = 'unconfirmed_dates'
export const missingStageDatesReason = 'missing_stage_dates'

export const chamberDataReasons = [
  staleContactsReason,
  unconfirmedDatesReason,
  missingStageDatesReason,
] as const

export const ChamberDataReason = Schema.Literals(chamberDataReasons)

export type ChamberDataReason = typeof ChamberDataReason.Type

export const staleContactsDays = 180

export const unconfirmedDatesDays = 30
