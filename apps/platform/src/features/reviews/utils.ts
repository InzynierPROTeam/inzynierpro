import type { ReviewPreview } from '@inzpro/api-contracts/modules/written-study/responses'
import { type DateInput, formatRelativeDate } from '@inzpro/utils/date'
import { getRouteApi } from '@tanstack/react-router'

export const reviewPreviewRouteApi = getRouteApi(
  '/(app)/_authenticated/_onboarded/_writtenValid/pisemny/powtorka',
)

export const noDueReviewsMessage = (nextDueAt: ReviewPreview['nextDueAt']): string =>
  nextDueAt === null
    ? 'Brak zaplanowanych powtórek. Odpowiadaj na pytania w nauce, a zaplanujemy je dla Ciebie.'
    : 'Na teraz nie masz pytań do powtórki. Wróć do nich później.'

export const shortNoDueReviewsMessage = (
  nextDueAt: ReviewPreview['nextDueAt'],
  now: DateInput,
): string =>
  nextDueAt === null
    ? 'Brak zaplanowanych powtórek.'
    : `Następna powtórka: ${formatRelativeDate(nextDueAt, now)}.`
