import { Schema } from 'effect'
import { Uuid } from '~domain/common/id.js'

export const SyllabusSeriesId = Uuid.pipe(Schema.brand('SyllabusSeriesId'))

export type SyllabusSeriesId = typeof SyllabusSeriesId.Type

export const SyllabusEditionId = Uuid.pipe(Schema.brand('SyllabusEditionId'))

export type SyllabusEditionId = typeof SyllabusEditionId.Type

export const SyllabusInterpretationId = Uuid.pipe(Schema.brand('SyllabusInterpretationId'))

export type SyllabusInterpretationId = typeof SyllabusInterpretationId.Type

export const legalActsSyllabus = 'legal_acts'
export const standardsSyllabus = 'standards'

export const syllabusKinds = [legalActsSyllabus, standardsSyllabus] as const

export const SyllabusKind = Schema.Literals(syllabusKinds)

export type SyllabusKind = typeof SyllabusKind.Type

export const detailedKnowledge = 'detailed'
export const generalKnowledge = 'general'

export const knowledgeDepths = [detailedKnowledge, generalKnowledge] as const

export const KnowledgeDepth = Schema.Literals(knowledgeDepths)

export type KnowledgeDepth = typeof KnowledgeDepth.Type

export const actSyllabusItem = 'act'
export const documentSyllabusItem = 'document'
export const syllabusItemKinds = [actSyllabusItem, documentSyllabusItem] as const

export const SyllabusItemKind = Schema.Literals(syllabusItemKinds)

export type SyllabusItemKind = typeof SyllabusItemKind.Type

export const listedAmendmentMode = 'listed'
export const byDateAmendmentMode = 'by_date'
export const noAmendmentMode = 'none'

export const amendmentModes = [listedAmendmentMode, byDateAmendmentMode, noAmendmentMode] as const

export const AmendmentMode = Schema.Literals(amendmentModes)

export type AmendmentMode = typeof AmendmentMode.Type

export const InterpretationVersion = Schema.Int.check(Schema.isGreaterThan(0)).pipe(
  Schema.brand('InterpretationVersion'),
)

export type InterpretationVersion = typeof InterpretationVersion.Type

export const maxSyllabusItems = 500
export const maxSyllabusTitleLength = 1000
export const maxSyllabusNameLength = 200
export const maxSyllabusNumberLength = 80

export const syllabusRefusals = [
  'unknownSession',
  'unknownPath',
  'unknownDocument',
  'incompleteOrder',
  'repeatedPath',
  'missingFile',
  'unsupportedFormat',
  'blockedReview',
  'alreadyConfirmed',
] as const

export const SyllabusRefusal = Schema.Literals(syllabusRefusals)

export type SyllabusRefusal = typeof SyllabusRefusal.Type

export const unreadableCitationProblem = 'unreadableCitation' as const
export const unreadableAmendmentProblem = 'unreadableAmendment' as const
export const unknownMarkingProblem = 'unknownMarking' as const
export const noApplicabilityProblem = 'noApplicability' as const
export const unknownCitationProblem = 'unknownCitation' as const
export const uncheckedCitationProblem = 'uncheckedCitation' as const

export const syllabusReadingProblems = [
  unreadableCitationProblem,
  unreadableAmendmentProblem,
  unknownMarkingProblem,
  noApplicabilityProblem,
  unknownCitationProblem,
  uncheckedCitationProblem,
] as const

export const SyllabusReadingProblem = Schema.Literals(syllabusReadingProblems)

export type SyllabusReadingProblem = typeof SyllabusReadingProblem.Type

export const addedSyllabusItem = 'added' as const
export const removedSyllabusItem = 'removed' as const
export const changedSyllabusItem = 'changed' as const

export const syllabusChanges = [
  addedSyllabusItem,
  removedSyllabusItem,
  changedSyllabusItem,
] as const

export const SyllabusChange = Schema.Literals(syllabusChanges)

export type SyllabusChange = typeof SyllabusChange.Type

export const amendmentsAspect = 'amendments' as const
export const applicabilityAspect = 'applicability' as const
export const depthAspect = 'depth' as const
export const partialScopeAspect = 'partialScope' as const

export const syllabusChangeAspects = [
  amendmentsAspect,
  applicabilityAspect,
  depthAspect,
  partialScopeAspect,
] as const

export const SyllabusChangeAspect = Schema.Literals(syllabusChangeAspects)

export type SyllabusChangeAspect = typeof SyllabusChangeAspect.Type

export const notInterpretedBlocker = 'notInterpreted' as const
export const unreadRowsBlocker = 'unreadRows' as const
export const failedBuildBlocker = 'failedBuild' as const
export const pendingBuildBlocker = 'pendingBuild' as const
export const unpublishedEditionBlocker = 'unpublishedEdition' as const
export const openBuildWarningsBlocker = 'openBuildWarnings' as const

export const syllabusBlockers = [
  notInterpretedBlocker,
  unreadRowsBlocker,
  failedBuildBlocker,
  pendingBuildBlocker,
  unpublishedEditionBlocker,
  openBuildWarningsBlocker,
] as const

export const SyllabusBlocker = Schema.Literals(syllabusBlockers)

export type SyllabusBlocker = typeof SyllabusBlocker.Type

export const documentWithoutQuestionsAdvisory = 'documentWithoutQuestions' as const
export const outsidePartialScopeAdvisory = 'outsidePartialScope' as const
export const invalidatedBlueprintAdvisory = 'invalidatedBlueprint' as const

export const syllabusAdvisories = [
  documentWithoutQuestionsAdvisory,
  outsidePartialScopeAdvisory,
  invalidatedBlueprintAdvisory,
] as const

export const SyllabusAdvisory = Schema.Literals(syllabusAdvisories)

export type SyllabusAdvisory = typeof SyllabusAdvisory.Type
