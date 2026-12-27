import {
  combinedQualificationKindCode,
  constructionQualificationKindCode,
  designQualificationKindCode,
  type QualificationKindCode,
} from '@inzpro/domain/modules/qualification-paths/qualification-kind'
import {
  restrictedQualificationScopeCode,
  unrestrictedQualificationScopeCode,
  type QualificationScopeCode,
} from '@inzpro/domain/modules/qualification-paths/qualification-scope'
import {
  architecturalSpecializationCode,
  bridgeSpecializationCode,
  demolitionSpecializationCode,
  electricalSpecializationCode,
  hydrotechnicalSpecializationCode,
  railwayControlSpecializationCode,
  railwayStructuresSpecializationCode,
  roadSpecializationCode,
  sanitarySpecializationCode,
  structuralSpecializationCode,
  telecommunicationsSpecializationCode,
  type SpecializationCode,
} from '@inzpro/domain/modules/qualification-paths/specialization'

export type SyllabusPathCodes = {
  readonly specialization: SpecializationCode
  readonly kind: QualificationKindCode
  readonly scope: QualificationScopeCode
}

const piibSpecializations = {
  Kb: structuralSpecializationCode,
  ID: roadSpecializationCode,
  IM: bridgeSpecializationCode,
  IKl: railwayStructuresSpecializationCode,
  IKz: railwayControlSpecializationCode,
  IH: hydrotechnicalSpecializationCode,
  IW: demolitionSpecializationCode,
  IT: telecommunicationsSpecializationCode,
  IS: sanitarySpecializationCode,
  IE: electricalSpecializationCode,
} as const

export type PiibColumn = keyof typeof piibSpecializations

export const piibLetters = ['P', 'W', 'Po', 'Wo', 'M'] as const

export type PiibLetter = (typeof piibLetters)[number]

const piibScopes = [
  { scope: unrestrictedQualificationScopeCode, design: 'P', construction: 'W' },
  { scope: restrictedQualificationScopeCode, design: 'Po', construction: 'Wo' },
] as const

const piibKinds = (design: boolean, construction: boolean) => {
  const applies = {
    [designQualificationKindCode]: design,
    [constructionQualificationKindCode]: construction,
    [combinedQualificationKindCode]: design || construction,
  }

  return (
    [
      designQualificationKindCode,
      constructionQualificationKindCode,
      combinedQualificationKindCode,
    ] as const
  ).filter(kind => applies[kind])
}

export const piibPaths = (
  column: PiibColumn,
  letters: ReadonlyArray<PiibLetter>,
): ReadonlyArray<SyllabusPathCodes> =>
  piibScopes.flatMap(scoped =>
    piibKinds(letters.includes(scoped.design), letters.includes(scoped.construction)).map(
      (kind): SyllabusPathCodes => ({
        specialization: piibSpecializations[column],
        kind,
        scope: scoped.scope,
      }),
    ),
  )

const iarpLines = {
  1: { kind: designQualificationKindCode, scope: unrestrictedQualificationScopeCode },
  2: { kind: constructionQualificationKindCode, scope: unrestrictedQualificationScopeCode },
  3: { kind: combinedQualificationKindCode, scope: unrestrictedQualificationScopeCode },
  4: { kind: designQualificationKindCode, scope: restrictedQualificationScopeCode },
  5: { kind: constructionQualificationKindCode, scope: restrictedQualificationScopeCode },
  6: { kind: combinedQualificationKindCode, scope: restrictedQualificationScopeCode },
} as const

export const iarpLineNumbers = [1, 2, 3, 4, 5, 6] as const

export type IarpLine = keyof typeof iarpLines

export const iarpPaths = (line: IarpLine): SyllabusPathCodes => ({
  specialization: architecturalSpecializationCode,
  ...iarpLines[line],
})
