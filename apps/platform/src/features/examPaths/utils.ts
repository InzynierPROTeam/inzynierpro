import { writtenExamAccess, type ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { getRouteApi } from '@tanstack/react-router'
import { safeRedirectPath } from '~platform/utils/redirect'

export const accessExtensionRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/rozszerz-dostep',
)

export const getAccessReturnPath = (value: string | undefined, part: ExamPart) => {
  const target = safeRedirectPath(value)

  if (value !== undefined && !target.startsWith('/rozszerz-dostep')) {
    return target
  }

  return part === writtenExamAccess ? '/pisemny' : '/ustny'
}
