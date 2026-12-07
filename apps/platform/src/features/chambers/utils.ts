import type { ChamberContacts } from '@inzpro/api-contracts/modules/exam-calendar/responses'
import type { MyChamberResponse } from '@inzpro/api-contracts/modules/preparation/responses'

export const getGoogleMapsSearchUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`

export const chamberDetails = (chamber: ChamberContacts) => {
  const records = [...chamber.offices, ...chamber.websites]
  const primaryOffice = chamber.offices.find(office => office.isPrimary) ?? chamber.offices[0]

  return {
    name: chamber.name,
    shortName: chamber.shortName,
    websites: chamber.websites,
    primaryOffice,
    otherOffices: chamber.offices.filter(office => office !== primaryOffice),
    checkedAt: records
      .map(record => record.checkedAt)
      .sort((a, b) => a.localeCompare(b))
      .at(-1),
    sources: [...new Set(records.map(record => record.sourceUrl))],
  }
}

export type ChamberDetails = ReturnType<typeof chamberDetails>

export const generalChamberDetails = (data: typeof MyChamberResponse.Type) =>
  chamberDetails(data.generalChamber)

export const districtChamberDetails = (data: typeof MyChamberResponse.Type) =>
  data.districtChamber === null ? null : chamberDetails(data.districtChamber)

export const districtChamberAddress = (data: typeof MyChamberResponse.Type) =>
  districtChamberDetails(data)?.primaryOffice?.address ?? null
