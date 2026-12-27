import { catalogueId } from './CatalogueId.js'

// EXTERNAL: Verified 2026-11-13 against the official national chamber publications: The addresses are below. PIIB 2029–2030 are planning estimates, not published exam dates.
const engineersScheduleUrl =
  'https://www.piib.org.pl/organy/krajowa-komisja-kwalifikacyjna/terminarz-posiedzen-kkk'

const architectsScheduleUrl =
  'https://www.izbaarchitektow.pl/kategoria/uprawnienia_egzamin-na-uprawnienia-budowlane-w-specjalnosci-architektonicznej,287'

export const scheduleCheckedAt = '2026-11-13T11:00:00.000Z'

export const scheduleUrlOf = (chamberId: string) =>
  chamberId === catalogueId('50', 1) ? engineersScheduleUrl : architectsScheduleUrl

export const catalogueSessions = [
  {
    id: catalogueId('90', 1),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Wiosenna',
    day: '2027-05-21',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 2),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Wiosenna',
    day: '2027-05-14',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 3),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Jesienna',
    day: '2027-11-19',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 4),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Jesienna',
    day: '2027-11-19',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 5),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Wiosenna',
    day: '2028-05-26',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 6),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Wiosenna',
    day: '2028-05-19',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 7),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Jesienna',
    day: '2028-11-17',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 8),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Jesienna',
    day: '2028-11-17',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 9),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Wiosenna',
    day: '2029-05-18',
    isConfirmed: false,
  },
  {
    id: catalogueId('90', 10),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Wiosenna',
    day: '2029-05-18',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 11),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Jesienna',
    day: '2029-11-16',
    isConfirmed: false,
  },
  {
    id: catalogueId('90', 12),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Jesienna',
    day: '2029-11-16',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 13),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Wiosenna',
    day: '2030-05-17',
    isConfirmed: false,
  },
  {
    id: catalogueId('90', 14),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Wiosenna',
    day: '2030-05-17',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 15),
    chamberId: catalogueId('50', 1),
    name: 'Sesja Jesienna',
    day: '2026-11-20',
    isConfirmed: true,
  },
  {
    id: catalogueId('90', 16),
    chamberId: catalogueId('50', 2),
    name: 'Sesja Jesienna',
    day: '2026-11-20',
    isConfirmed: true,
  },
] as const
