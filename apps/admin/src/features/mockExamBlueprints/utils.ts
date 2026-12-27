import type { PublishExamBlueprintVersionError } from '@inzpro/api-client/modules/admin-exam-blueprints'
import { defaultPageLimit, PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import {
  emptyExamSection,
  examDocumentOutsidePath,
  examSharedDocument,
  examThresholdOutOfRange,
  noExamSections,
  type InvalidExamBlueprintReason,
} from '@inzpro/domain/modules/mock-exams/exam-blueprint'
import { getRouteApi } from '@tanstack/react-router'
import { Match } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import type { BlueprintsSearch } from './validation'

export const blueprintsRouteApi = getRouteApi('/_authenticated/_staff/mock-exam-blueprints/')

export const blueprintsPage = ({
  page = PageNumber.make(1),
  pageSize = defaultPageLimit,
}: BlueprintsSearch) => ({ page, limit: PageLimit.make(pageSize) })

export const blueprintRouteApi = getRouteApi(
  '/_authenticated/_staff/mock-exam-blueprints/$blueprintId',
)

export const violationNames = {
  [noExamSections]: m['mockExamBlueprints.violation.noSections'],
  [emptyExamSection]: m['mockExamBlueprints.violation.emptySection'],
  [examThresholdOutOfRange]: m['mockExamBlueprints.violation.threshold'],
  [examSharedDocument]: m['mockExamBlueprints.violation.sharedDocument'],
  [examDocumentOutsidePath]: m['mockExamBlueprints.violation.documentOutsidePath'],
} satisfies Record<InvalidExamBlueprintReason, () => string>

export const refusalTitle = (error: PublishExamBlueprintVersionError) =>
  Match.value(error).pipe(
    Match.tag('ExamBlueprintRefused', ({ reason }) => violationNames[reason]()),
    Match.orElse(() => m['mockExamBlueprints.error']()),
  )
