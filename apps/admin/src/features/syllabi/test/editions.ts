import { SyllabusEditionDetails } from '@inzpro/api-contracts/modules/syllabi/responses'
import { Schema } from 'effect'

export const detailsOfList = Schema.decodeSync(SyllabusEditionDetails)({
  edition: {
    id: '10000000-0000-7000-8000-000000000002',
    seriesId: '10000000-0000-7000-8000-000000000003',
    number: '1/2026',
    publishedOn: '2026-01-10T00:00:00.000Z',
    stateDate: '2026-01-01T00:00:00.000Z',
    previousEditionId: null,
    sessionIds: [],
  },
  series: {
    id: '10000000-0000-7000-8000-000000000003',
    generalChamberId: '10000000-0000-7000-8000-000000000004',
    kind: 'legal_acts',
    name: 'List',
  },
  pdf: { url: 'https://storage.example.com/list', pageCount: 3 },
  interpretation: null,
})
