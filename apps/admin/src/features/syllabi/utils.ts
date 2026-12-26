import type { SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import type { SyllabusBuildStatus } from '@inzpro/api-contracts/modules/syllabi/responses'
import { defaultPageLimit, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import {
  actSyllabusItem,
  byDateAmendmentMode,
  detailedKnowledge,
  documentSyllabusItem,
  generalKnowledge,
  legalActsSyllabus,
  listedAmendmentMode,
  noAmendmentMode,
  standardsSyllabus,
  type SyllabusReadingProblem,
} from '@inzpro/domain/modules/learning-content/syllabus'
import { joinWithDivider } from '@inzpro/utils/string'
import { getRouteApi } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import type { SyllabiSearch } from './validation'

export const syllabiRouteApi = getRouteApi('/_authenticated/_staff/syllabi/')

export const syllabusEditionRouteApi = getRouteApi('/_authenticated/_staff/syllabi/$editionId')

export const pathScopeRouteApi = getRouteApi('/_authenticated/_staff/syllabi/paths')

export const movedBy = <Item>(items: ReadonlyArray<Item>, index: number, offset: number) => {
  const moved = [...items]
  const [item] = moved.splice(index, 1)

  if (item !== undefined) {
    moved.splice(index + offset, 0, item)
  }

  return moved
}

export const syllabiPage = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
}: SyllabiSearch) => ({ page, limit: PageLimit.make(pageSize) })

export const syllabusKindNames = {
  [legalActsSyllabus]: m['syllabi.legalActs'],
  [standardsSyllabus]: m['syllabi.standards'],
}

export const pathLabel = (path: SyllabusOptions['paths'][number], options: SyllabusOptions) => {
  const chamber = options.chambers.find(candidate => candidate.id === path.generalChamberId)

  return joinWithDivider([chamber?.shortName, path.name], ' · ')
}

export const seriesLabel = (
  series: SyllabusOptions['series'][number],
  options: SyllabusOptions,
) => {
  const chamber = options.chambers.find(candidate => candidate.id === series.generalChamberId)

  return joinWithDivider([chamber?.shortName, series.name], ' · ')
}

export const itemKindNames = {
  [actSyllabusItem]: m['syllabi.act'],
  [documentSyllabusItem]: m['syllabi.document'],
}

export const amendmentModeNames = {
  [listedAmendmentMode]: m['syllabi.listedAmendments'],
  [byDateAmendmentMode]: m['syllabi.amendmentsByDate'],
  [noAmendmentMode]: m['syllabi.noAmendments'],
}

export const unspecifiedDepth = ''

export const depthNames = {
  [unspecifiedDepth]: m['syllabi.depthUnspecified'],
  [detailedKnowledge]: m['syllabi.depthDetailed'],
  [generalKnowledge]: m['syllabi.depthGeneral'],
}

export const buildStatusNames: Record<SyllabusBuildStatus, () => string> = {
  queued: m['syllabi.buildQueued'],
  built: m['syllabi.buildBuilt'],
  failed: m['syllabi.buildFailed'],
}

export const readingProblemNames: Record<SyllabusReadingProblem, () => string> = {
  unreadableCitation: m['syllabi.problemUnreadableCitation'],
  unreadableAmendment: m['syllabi.problemUnreadableAmendment'],
  unknownMarking: m['syllabi.problemUnknownMarking'],
  noApplicability: m['syllabi.problemNoApplicability'],
  unknownCitation: m['syllabi.problemUnknownCitation'],
}
