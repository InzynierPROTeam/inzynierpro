import { Schema } from 'effect'

export const initialRevision = 'initial'
export const cosmeticChange = 'cosmetic'
export const substantiveChange = 'substantive'
export const revisionChangeKindValues = [cosmeticChange, substantiveChange] as const
export const recordedChangeKindValues = [initialRevision, ...revisionChangeKindValues] as const

export const RevisionChangeKind = Schema.Literals(revisionChangeKindValues)

export type RevisionChangeKind = typeof RevisionChangeKind.Type

export const RecordedChangeKind = Schema.Literals(recordedChangeKindValues)

export type RecordedChangeKind = typeof RecordedChangeKind.Type
