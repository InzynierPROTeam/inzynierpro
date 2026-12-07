import { GeneralChamberContacts } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import { Schema } from 'effect'
import { describe, expect, it } from 'vitest'
import { chamberDetails } from '~platform/features/chambers/utils'

const office = (id: string, isPrimary: boolean, checkedAt: string, sourceUrl: string) => ({
  id,
  name: `Biuro ${id.slice(-1)}`,
  address: 'ul. Kujawska 1, 00-001 Warszawa',
  isPrimary,
  openingHours: null,
  sourceUrl,
  checkedAt,
  phones: [],
  emails: [],
})

const chamber = Schema.decodeSync(GeneralChamberContacts)({
  id: '40000000-0000-4000-8000-000000000001',
  name: 'Polska Izba Inżynierów Budownictwa',
  shortName: 'PIIB',
  offices: [
    office(
      '41000000-0000-4000-8000-000000000001',
      false,
      '2026-10-01T00:00:00.000Z',
      'https://piib.org.pl/kontakt',
    ),
    office(
      '41000000-0000-4000-8000-000000000002',
      true,
      '2026-09-01T00:00:00.000Z',
      'https://piib.org.pl/kontakt',
    ),
  ],
  websites: [
    {
      id: '42000000-0000-4000-8000-000000000001',
      url: 'https://www.piib.org.pl/',
      label: null,
      kind: 'website',
      sourceUrl: 'https://piib.org.pl/o-nas',
      checkedAt: '2026-11-15T00:00:00.000Z',
    },
  ],
})

describe('chamber details', () => {
  it('puts the primary office first and keeps the others in their order', () => {
    const details = chamberDetails(chamber)

    expect(details.primaryOffice?.id).toBe('41000000-0000-4000-8000-000000000002')
    expect(details.otherOffices.map(other => other.id)).toEqual([
      '41000000-0000-4000-8000-000000000001',
    ])
  })

  it('takes the latest check and each source once', () => {
    const details = chamberDetails(chamber)

    expect(details.checkedAt).toBe('2026-11-15T00:00:00.000Z')
    expect(details.sources).toEqual(['https://piib.org.pl/kontakt', 'https://piib.org.pl/o-nas'])
  })

  it('has no office or check without contacts', () => {
    const details = chamberDetails({ ...chamber, offices: [], websites: [] })

    expect(details.primaryOffice).toBeUndefined()
    expect(details.checkedAt).toBeUndefined()
    expect(details.sources).toEqual([])
  })
})
