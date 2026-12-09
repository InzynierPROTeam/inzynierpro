import { Schema } from 'effect'

export const inForceSection = 'in_force'
export const repealedSection = 'repealed'

export const documentSectionStatusValues = [inForceSection, repealedSection] as const

export const DocumentSectionStatus = Schema.Literals(documentSectionStatusValues)

export type DocumentSectionStatus = typeof DocumentSectionStatus.Type
