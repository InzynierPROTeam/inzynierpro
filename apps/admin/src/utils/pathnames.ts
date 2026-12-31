import type { FileRouteTypes } from '../routeTree.gen.ts'

type LocalizedPathname = {
  pl: string
  en: string
}

export const rootPath = '/'

export const translatedPathnames = {
  '/oauth/authorize': { pl: '/oauth/authorize', en: '/en/oauth/authorize' },
  '/oauth/consent': { pl: '/oauth/consent', en: '/en/oauth/consent' },
  '/candidates/add': { pl: '/kandydaci/dodaj', en: '/en/candidates/add' },
  '/candidates/$id': { pl: '/kandydaci/$id', en: '/en/candidates/$id' },
  '/candidates': { pl: '/kandydaci', en: '/en/candidates' },
  '/ai-work': { pl: '/praca-z-ai', en: '/en/ai-work' },
  '/image-requests': { pl: '/wnioski-o-ilustracje', en: '/en/image-requests' },
  '/publication-batches': { pl: '/do-publikacji', en: '/en/ready-to-publish' },
  '/editorial-guidelines': { pl: '/wytyczne-redakcyjne', en: '/en/editorial-guidelines' },
  '/connected-apps': { pl: '/polaczone-aplikacje', en: '/en/connected-apps' },
  '/sources/editions/$editionId/units/add': {
    pl: '/zrodla/wydania/$editionId/jednostki/dodaj',
    en: '/en/sources/editions/$editionId/units/add',
  },
  '/sources/editions/$editionId/relocations/add': {
    pl: '/zrodla/wydania/$editionId/przeniesienia/dodaj',
    en: '/en/sources/editions/$editionId/relocations/add',
  },
  '/sources/editions/$editionId': {
    pl: '/zrodla/wydania/$editionId',
    en: '/en/sources/editions/$editionId',
  },
  '/sources/$documentId/editions/add': {
    pl: '/zrodla/$documentId/wydania/dodaj',
    en: '/en/sources/$documentId/editions/add',
  },
  '/sources/add-eli': { pl: '/zrodla/dodaj-z-eli', en: '/en/sources/add-eli' },
  '/sources/add': { pl: '/zrodla/dodaj', en: '/en/sources/add' },
  '/sources/$documentId': { pl: '/zrodla/$documentId', en: '/en/sources/$documentId' },
  '/sources': { pl: '/zrodla', en: '/en/sources' },
  '/syllabi/add-series': { pl: '/wykazy/dodaj-serie', en: '/en/syllabi/add-series' },
  '/syllabi/add': { pl: '/wykazy/dodaj', en: '/en/syllabi/add' },
  '/syllabi/paths': { pl: '/wykazy/sciezki', en: '/en/syllabi/paths' },
  '/syllabi/$editionId': { pl: '/wykazy/$editionId', en: '/en/syllabi/$editionId' },
  '/syllabi': { pl: '/wykazy', en: '/en/syllabi' },
  '/path-catalogue/add': { pl: '/katalog-sciezek/dodaj', en: '/en/path-catalogue/add' },
  '/path-catalogue/$pathId': {
    pl: '/katalog-sciezek/$pathId',
    en: '/en/path-catalogue/$pathId',
  },
  '/path-catalogue': { pl: '/katalog-sciezek', en: '/en/path-catalogue' },
  '/specializations/add': { pl: '/specjalnosci/dodaj', en: '/en/specializations/add' },
  '/specializations/$specializationId': {
    pl: '/specjalnosci/$specializationId',
    en: '/en/specializations/$specializationId',
  },
  '/specializations': { pl: '/specjalnosci', en: '/en/specializations' },
  '/qualification-kinds/add': { pl: '/rodzaje-uprawnien/dodaj', en: '/en/qualification-kinds/add' },
  '/qualification-kinds/$kindId': {
    pl: '/rodzaje-uprawnien/$kindId',
    en: '/en/qualification-kinds/$kindId',
  },
  '/qualification-kinds': { pl: '/rodzaje-uprawnien', en: '/en/qualification-kinds' },
  '/qualification-scopes/add': {
    pl: '/zakresy-uprawnien/dodaj',
    en: '/en/qualification-scopes/add',
  },
  '/qualification-scopes/$scopeId': {
    pl: '/zakresy-uprawnien/$scopeId',
    en: '/en/qualification-scopes/$scopeId',
  },
  '/qualification-scopes': { pl: '/zakresy-uprawnien', en: '/en/qualification-scopes' },
  '/chamber-contacts': { pl: '/kontakty-izb', en: '/en/chamber-contacts' },
  '/chamber-process': { pl: '/przebieg-izb', en: '/en/chamber-process' },
  '/chamber-contacts/$ownerKind/$ownerId/offices/$officeId': {
    pl: '/kontakty-izb/$ownerKind/$ownerId/biura/$officeId',
    en: '/en/chamber-contacts/$ownerKind/$ownerId/offices/$officeId',
  },
  '/chamber-contacts/$ownerKind/$ownerId/websites/$websiteId': {
    pl: '/kontakty-izb/$ownerKind/$ownerId/strony/$websiteId',
    en: '/en/chamber-contacts/$ownerKind/$ownerId/websites/$websiteId',
  },
  '/chamber-process/$generalChamberId/stages/$stageId': {
    pl: '/przebieg-izb/$generalChamberId/etapy/$stageId',
    en: '/en/chamber-process/$generalChamberId/stages/$stageId',
  },
  '/chamber-process/$generalChamberId/items/$itemId': {
    pl: '/przebieg-izb/$generalChamberId/pozycje/$itemId',
    en: '/en/chamber-process/$generalChamberId/items/$itemId',
  },
  '/chambers/add': { pl: '/izby/dodaj', en: '/en/chambers/add' },
  '/chamber-contacts/$ownerKind/$ownerId/add-office': {
    pl: '/kontakty-izb/$ownerKind/$ownerId/dodaj-biuro',
    en: '/en/chamber-contacts/$ownerKind/$ownerId/add-office',
  },
  '/chamber-contacts/$ownerKind/$ownerId/add-website': {
    pl: '/kontakty-izb/$ownerKind/$ownerId/dodaj-strone',
    en: '/en/chamber-contacts/$ownerKind/$ownerId/add-website',
  },
  '/chamber-contacts/$ownerKind/$ownerId': {
    pl: '/kontakty-izb/$ownerKind/$ownerId',
    en: '/en/chamber-contacts/$ownerKind/$ownerId',
  },
  '/chamber-process/$generalChamberId/add-stage': {
    pl: '/przebieg-izb/$generalChamberId/dodaj-etap',
    en: '/en/chamber-process/$generalChamberId/add-stage',
  },
  '/chamber-process/$generalChamberId/add-item': {
    pl: '/przebieg-izb/$generalChamberId/dodaj-pozycje',
    en: '/en/chamber-process/$generalChamberId/add-item',
  },
  '/chamber-process/$generalChamberId': {
    pl: '/przebieg-izb/$generalChamberId',
    en: '/en/chamber-process/$generalChamberId',
  },
  '/chambers/$chamberId': { pl: '/izby/$chamberId', en: '/en/chambers/$chamberId' },
  '/chambers': { pl: '/izby', en: '/en/chambers' },
  '/exam-sessions/add': { pl: '/sesje-egzaminacyjne/dodaj', en: '/en/exam-sessions/add' },
  '/exam-sessions/$sessionId': {
    pl: '/sesje-egzaminacyjne/$sessionId',
    en: '/en/exam-sessions/$sessionId',
  },
  '/exam-sessions': { pl: '/sesje-egzaminacyjne', en: '/en/exam-sessions' },
  '/oral-categories/add': { pl: '/kategorie-ustne/dodaj', en: '/en/oral-categories/add' },
  '/oral-categories/order': { pl: '/kategorie-ustne/kolejnosc', en: '/en/oral-categories/order' },
  '/oral-categories/$categoryId': {
    pl: '/kategorie-ustne/$categoryId',
    en: '/en/oral-categories/$categoryId',
  },
  '/oral-categories': { pl: '/kategorie-ustne', en: '/en/oral-categories' },
  '/mock-exam-blueprints/add': {
    pl: '/szablony-egzaminow/dodaj',
    en: '/en/mock-exam-blueprints/add',
  },
  '/mock-exam-blueprints/$blueprintId': {
    pl: '/szablony-egzaminow/$blueprintId',
    en: '/en/mock-exam-blueprints/$blueprintId',
  },
  '/mock-exam-blueprints': { pl: '/szablony-egzaminow', en: '/en/mock-exam-blueprints' },
  '/': { pl: '/', en: '/en' },
  '/sign-in': { pl: '/logowanie', en: '/en/sign-in' },
  '/verify-code': { pl: '/zweryfikuj-kod', en: '/en/verify-code' },
  '/no-access': { pl: '/brak-dostepu', en: '/en/no-access' },
  '/content/written-questions': {
    pl: '/tresci/pytania-pisemne',
    en: '/en/content/written-questions',
  },
  '/content/written-questions/add': {
    pl: '/tresci/pytania-pisemne/dodaj',
    en: '/en/content/written-questions/add',
  },
  '/content/written-questions/$questionId': {
    pl: '/tresci/pytania-pisemne/$questionId',
    en: '/en/content/written-questions/$questionId',
  },
  '/content/oral-questions': {
    pl: '/tresci/pytania-ustne',
    en: '/en/content/oral-questions',
  },
  '/content/oral-questions/add': {
    pl: '/tresci/pytania-ustne/dodaj',
    en: '/en/content/oral-questions/add',
  },
  '/content/oral-questions/$questionId': {
    pl: '/tresci/pytania-ustne/$questionId',
    en: '/en/content/oral-questions/$questionId',
  },
  '/content/oral-questions/$questionId/knowledge-checks/add': {
    pl: '/tresci/pytania-ustne/$questionId/dodaj-pytanie-sprawdzajace',
    en: '/en/content/oral-questions/$questionId/knowledge-checks/add',
  },
  '/content/knowledge-checks': {
    pl: '/tresci/pytania-sprawdzajace',
    en: '/en/content/knowledge-checks',
  },
  '/work': { pl: '/zgloszenia', en: '/en/work' },
  '/work/add': { pl: '/zgloszenia/dodaj', en: '/en/work/add' },
  '/work/$id': { pl: '/zgloszenia/$id', en: '/en/work/$id' },
  '/team': { pl: '/zespol', en: '/en/team' },
  '/team/add': { pl: '/zespol/dodaj', en: '/en/team/add' },
  '/team/$userId': { pl: '/zespol/$userId', en: '/en/team/$userId' },
} satisfies Record<FileRouteTypes['to'], LocalizedPathname>

const toUrlPattern = (path: string) => path.replace(/\$(\w+)/g, ':$1')

const localized = (en: string, pl: string): Array<['en' | 'pl', string]> => [
  ['en', en],
  ['pl', pl],
]

export const urlPatterns = [
  ...Object.entries(translatedPathnames).map(([pattern, { pl, en }]) => ({
    pattern: toUrlPattern(pattern),
    localized: localized(toUrlPattern(en), toUrlPattern(pl)),
  })),
  { pattern: '/:path(.*)?', localized: localized('/en/:path(.*)?', '/:path(.*)?') },
]
