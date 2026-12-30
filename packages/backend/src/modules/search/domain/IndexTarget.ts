import { Schema } from 'effect'

export const indexTargets = [
  'written',
  'oral',
  'written_revision',
  'oral_revision',
  'document',
  'fragment',
  'candidate',
  'discard',
] as const

export const IndexTarget = Schema.Literals(indexTargets)

export type IndexTarget = typeof IndexTarget.Type

export const entireIndex = 'all'
