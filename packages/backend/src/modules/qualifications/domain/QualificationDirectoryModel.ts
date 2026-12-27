import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import type { QualificationKindCode } from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { QualificationScopeCode } from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import type { SpecializationCode } from '@inzpro/domain/modules/qualification-paths/specialization'
import type { DateTime } from 'effect'

export type DirectoryChamber = {
  readonly id: GeneralChamberId
  readonly code: string
  readonly shortName: string
}

export type DirectorySession = {
  readonly id: ExamSessionId
  readonly generalChamberId: GeneralChamberId
  readonly name: string
  readonly writtenAt: DateTime.Utc
}

export type DirectoryPath = {
  readonly id: QualificationPathId
  readonly generalChamberId: GeneralChamberId
  readonly name: string
  readonly specialization: {
    readonly code: SpecializationCode
    readonly name: string
    readonly description: string | null
  }
  readonly kind: { readonly code: QualificationKindCode; readonly name: string }
  readonly scope: { readonly code: QualificationScopeCode; readonly name: string }
}
