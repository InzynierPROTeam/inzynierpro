import type { ChamberUpdate } from '@inzpro/api-contracts/modules/chamber-updates/requests'
import { formatDateTime } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { Match, Predicate } from 'effect'
import { websiteKindLabel } from '~admin/features/contacts/lib/website-kind-label'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

type Fields = ReadonlyArray<{ field: string; label: string; value: string | null }>

const dateTime = (value: string | null) =>
  value === null ? null : formatDateTime(value, undefined, getLocale())

const answer = (value: boolean) => (value ? m['chamberUpdates.yes']() : m['chamberUpdates.no']())

const contacts = (entries: ReadonlyArray<{ value: string; label: string | null }>) =>
  joinWithDivider(
    entries.map(({ value, label }) =>
      joinWithDivider([value, label].filter(Predicate.isNotNull), ' – '),
    ),
    ', ',
  ) || null

const field = (name: string, label: string, value: string | null) => ({
  field: name,
  label,
  value,
})

const published = (value: boolean) => field('published', m['chambers.published'](), answer(value))

const fieldsOf = (update: ChamberUpdate): Fields =>
  Match.value(update).pipe(
    Match.when({ kind: 'office' }, ({ entry }) => [
      field('name', m['contacts.officeName'](), entry.name),
      field('address', m['contacts.address'](), entry.address),
      field('openingHours', m['contacts.openingHours'](), entry.openingHours),
      field('phones', m['contacts.phone'](), contacts(entry.phones)),
      field('emails', m['contacts.email'](), contacts(entry.emails)),
      field('isPrimary', m['contacts.primary'](), answer(entry.isPrimary)),
      field('sortOrder', m['chambers.order'](), String(entry.sortOrder)),
      published(entry.published),
    ]),
    Match.when({ kind: 'website' }, ({ entry }) => [
      field('url', m['contacts.url'](), entry.url),
      field('label', m['contacts.label'](), entry.label),
      field('kind', m['contacts.kind'](), websiteKindLabel(entry.kind)),
      field('sortOrder', m['chambers.order'](), String(entry.sortOrder)),
      published(entry.published),
    ]),
    Match.when({ kind: 'stage_date' }, ({ entry }) => [
      field('startsAt', m['process.startsAt'](), dateTime(entry.startsAt)),
      field('endsAt', m['process.endsAt'](), dateTime(entry.endsAt)),
      field('isConfirmed', m['process.confirmed'](), answer(entry.isConfirmed)),
    ]),
    Match.when({ kind: 'exam_session' }, ({ entry }) => [
      field('name', m['chambers.name'](), entry.name),
      field('writtenAt', m['chamberUpdates.writtenAt'](), dateTime(entry.writtenAt)),
      field('isConfirmed', m['process.confirmed'](), answer(entry.isConfirmed)),
      field('oralPlanningAt', m['chamberUpdates.oralPlanningAt'](), dateTime(entry.oralPlanningAt)),
      field(
        'selectionClosesAt',
        m['chamberUpdates.selectionClosesAt'](),
        dateTime(entry.selectionClosesAt),
      ),
      published(entry.published),
    ]),
    Match.exhaustive,
  )

export const chamberUpdateRows = (change: ChamberUpdate, before: ChamberUpdate | null) => {
  const replaced = before === null ? [] : fieldsOf(before)

  return fieldsOf(change).map(({ field: name, label, value }) => {
    const current = replaced.find(candidate => candidate.field === name)?.value ?? null

    return {
      field: name,
      label,
      before: current,
      after: value,
      isChanged: before !== null && current !== value,
    }
  })
}
