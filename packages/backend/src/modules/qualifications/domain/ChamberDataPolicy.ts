import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import {
  type ChamberDataReason,
  missingStageDatesReason,
  staleContactsDays,
  staleContactsReason,
  unconfirmedDatesDays,
  unconfirmedDatesReason,
} from '@inzpro/domain/modules/work-items/chamber-data-check'
import { workTargetGeneralChamber } from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, DateTime, Option, Order } from 'effect'

import type { ChamberDataFacts, ChamberDataProblem, UpcomingSession } from './ChamberData.js'

const sessionProblem = (
  { generalChamberId, shortName }: UpcomingSession,
  reason: ChamberDataReason,
  examSessionId: Option.Option<ExamSessionId>,
): ChamberDataProblem => ({
  chamberType: workTargetGeneralChamber,
  chamberId: generalChamberId,
  chamberName: shortName,
  reason,
  examSessionId,
})

const byWrittenDate = Order.mapInput(
  DateTime.Order,
  (session: UpcomingSession) => session.writtenAt,
)

export const chamberDataProblems = (
  { contacts, sessions }: ChamberDataFacts,
  now: DateTime.Utc,
): ReadonlyArray<ChamberDataProblem> => {
  const staleBefore = DateTime.subtract(now, { days: staleContactsDays })
  const confirmationDue = DateTime.add(now, { days: unconfirmedDatesDays })

  const stale = contacts
    .filter(({ oldestCheckedAt }) => DateTime.isLessThan(oldestCheckedAt, staleBefore))
    .map(({ chamberType, chamberId, shortName }): ChamberDataProblem => ({
      chamberType,
      chamberId,
      chamberName: shortName,
      reason: staleContactsReason,
      examSessionId: Option.none(),
    }))

  const perChamber = Object.values(
    Arr.groupBy(
      sessions.filter(session => DateTime.isGreaterThan(session.writtenAt, now)),
      session => session.generalChamberId,
    ),
  )

  const fromSessions = perChamber.flatMap(upcoming => {
    const [next] = Arr.sort(upcoming, byWrittenDate)
    const undated = upcoming.find(session => session.stageDates === 0)

    const unconfirmed =
      DateTime.isLessThanOrEqualTo(next.writtenAt, confirmationDue) &&
      (!next.isConfirmed || next.unconfirmedStageDates > 0)

    return [
      ...(unconfirmed
        ? [sessionProblem(next, unconfirmedDatesReason, Option.some(next.examSessionId))]
        : []),
      ...(undated ? [sessionProblem(undated, missingStageDatesReason, Option.none())] : []),
    ]
  })

  return [...stale, ...fromSessions]
}
