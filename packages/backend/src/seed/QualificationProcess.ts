import { POLAND_TIME_ZONE } from '@inzpro/config/localization'
import {
  afterExamProcessStagePhase,
  examProcessStagePhase,
  formalitiesProcessStagePhase,
  type ProcessStagePhase,
  writtenExamProcessStageCode,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import {
  type AnyRichContentNode,
  RichContent,
  richContentVersion,
} from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { catalogueId } from './CatalogueId.js'
import { paragraph, plain } from './RichText.js'

const checkedAt = '2026-11-26T12:00:00.000Z'
const oralWindowsCheckedAt = '2026-12-02T12:00:00.000Z'

const piib = catalogueId('50', 1)
const iarp = catalogueId('50', 2)

const piibSpring2027 = catalogueId('90', 1)
const piibAutumn2026 = catalogueId('90', 15)
const iarpAutumn2026 = catalogueId('90', 16)

const piibDolnoslaska = catalogueId('51', 1)
const piibLubelska = catalogueId('51', 3)
const piibMazowiecka = catalogueId('51', 7)
const iarpMalopolska = catalogueId('51', 22)

// EXTERNAL: Only facts stated on the chamber pages in `sources` are seeded, as of each row's `checkedAt`.
const sources = {
  piibSchedule:
    'https://www.piib.org.pl/organy/krajowa-komisja-kwalifikacyjna/terminarz-posiedzen-kkk',
  doiibPractice: 'https://dos.piib.org.pl/uprawnienia-budowlane/praktyka-zawodowa/',
  doiibApplications: 'https://dos.piib.org.pl/wnioski-w-sesji-2-2025/',
  doiibExam:
    'https://dos.piib.org.pl/uprawnienia-budowlane/wnioski-o-nadanie-uprawnien/ogloszenia-przewodniczacego-okk-w-sprawie-terminow/',
  doiibFees: 'https://dos.piib.org.pl/uprawnienia-budowlane/wnioski-o-nadanie-uprawnien/oplaty/',
  loiibSession: 'https://lub.piib.org.pl/uprawnienia/sesja-egzaminacyjna/',
  moiibApplications:
    'https://maz.piib.org.pl/uprawnienia-kwalifikacje-egzaminy/informacje-okk/1995-wnioski-o-nadawanie-uprawnien-budowlanych-sesja-jesien-2026-r-planowany-termin-egzaminu-pisemnego-20-listopada-2026-r',
  iarpExam:
    'https://www.izbaarchitektow.pl/kategoria/uprawnienia_egzamin-na-uprawnienia-budowlane-w-specjalnosci-architektonicznej,287',
  mpoiaLicences: 'https://www.mpoia.pl/index.php/ksztalcenie/uprawnienia',
  poiaLicences: 'https://pomorska.iarp.pl/architekci,3/uprawnienia,18',
}

type StageSeed = {
  readonly code: string
  readonly name: string
  readonly phase: ProcessStagePhase
  readonly sourceUrl: string
  readonly description: ReadonlyArray<string>
}

const piibStages: ReadonlyArray<StageSeed> = [
  {
    code: 'practice-documents',
    name: 'Praktyka zawodowa i dokumenty',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.doiibPractice,
    description: [
      'Uprawnienia budowlane uzyskuje się po odbyciu praktyki zawodowej pod kierunkiem osoby posiadającej odpowiednie uprawnienia budowlane i po zdaniu egzaminu.',
      'Do wniosku dołącza się m.in. oświadczenie osoby kierującej praktyką, zbiorcze zestawienie odbytej praktyki oraz decyzję o uprawnieniach i zaświadczenie o przynależności do izby osoby kierującej praktyką.',
    ],
  },
  {
    code: 'application',
    name: 'Wniosek do okręgowej komisji kwalifikacyjnej',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.loiibSession,
    description: [
      'Wniosek o nadanie uprawnień budowlanych składa się w okręgowej komisji kwalifikacyjnej w terminie ogłoszonym przez okręgową izbę.',
      'Przed złożeniem wniosku trzeba zarejestrować się w Portalu PIIB. Do wniosku dołącza się dowód uiszczenia opłaty za postępowanie kwalifikacyjne.',
    ],
  },
  {
    code: 'admission-decision',
    name: 'Kwalifikacja do egzaminu',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.loiibSession,
    description: [
      'Okręgowa komisja kwalifikacyjna sprawdza złożone dokumenty i kwalifikuje wnioskodawcę do egzaminu. W Lubelskiej OIIB kwalifikacja dokumentów na sesję jesienną 2026 odbyła się w drugiej połowie sierpnia.',
    ],
  },
  {
    code: 'exam-fee',
    name: 'Opłaty za postępowanie i egzamin',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.doiibFees,
    description: [
      'Wysokość opłat ustala Krajowa Rada PIIB (uchwała nr PIIB/KR/0049/2026 z 29 kwietnia 2026 r.). Pierwszą ratę, za postępowanie kwalifikacyjne, wpłaca się na konto okręgowej izby.',
      'Uprawnienia do projektowania albo do kierowania robotami budowlanymi: postępowanie kwalifikacyjne 1800 zł, egzamin 1800 zł, powtórna część ustna 1150 zł.',
      'Uprawnienia łączne do projektowania i kierowania robotami budowlanymi: postępowanie kwalifikacyjne 2700 zł, egzamin 2700 zł, powtórna część ustna 1650 zł.',
    ],
  },
  {
    code: writtenExamProcessStageCode,
    name: 'Egzamin pisemny',
    phase: examProcessStagePhase,
    sourceUrl: sources.piibSchedule,
    description: [
      'Część pisemna odbywa się w dniu sesji egzaminacyjnej wyznaczonym przez Krajową Komisję Kwalifikacyjną PIIB.',
    ],
  },
  {
    code: 'oral-exam',
    name: 'Egzamin ustny',
    phase: examProcessStagePhase,
    sourceUrl: sources.doiibExam,
    description: [
      'Część ustna odbywa się po części pisemnej, w terminie wyznaczonym każdemu kandydatowi indywidualnie. W Dolnośląskiej OIIB egzamin ustny odbywa się w siedzibie izby, a o terminie egzaminu kandydat jest zawiadamiany listem poleconym.',
    ],
  },
  {
    code: 'licence-decision',
    name: 'Decyzja o nadaniu uprawnień',
    phase: afterExamProcessStagePhase,
    sourceUrl: sources.loiibSession,
    description: [
      'Po zdanym egzaminie wydawana jest decyzja o nadaniu uprawnień budowlanych. Decyzja staje się prawomocna po upływie 14 dni od daty jej odbioru lub następnego dnia po złożeniu oświadczenia o zrzeczeniu się prawa do wniesienia odwołania.',
      'Następnie następuje wpis do centralnego rejestru osób posiadających uprawnienia budowlane (e-CRUB).',
    ],
  },
  {
    code: 'membership',
    name: 'Wpis na listę członków izby',
    phase: afterExamProcessStagePhase,
    sourceUrl: sources.loiibSession,
    description: [
      'Wniosek o wpis na listę członków okręgowej izby można złożyć po uzyskaniu wpisu w bazie e-CRUB. W Lubelskiej OIIB wysyła się go e-mailem do działu członkowskiego wraz ze skanem decyzji o uprawnieniach.',
    ],
  },
]

const iarpStages: ReadonlyArray<StageSeed> = [
  {
    code: 'practice-documents',
    name: 'Praktyka zawodowa i dokumenty',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.mpoiaLicences,
    description: [
      'Praktykę zawodową odbywa się zgodnie z rozporządzeniem z 29 kwietnia 2019 r. Wymagany wymiar praktyki zależy od rodzaju uprawnień, na przykład do projektowania bez ograniczeń jest to rok praktyki przy sporządzaniu projektów i rok praktyki na budowie.',
      'Do wniosku dołącza się oświadczenie potwierdzające odbycie praktyki zawodowej oraz zbiorcze zestawienie odbytej praktyki.',
    ],
  },
  {
    code: 'application',
    name: 'Wniosek do okręgowej komisji kwalifikacyjnej',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.iarpExam,
    description: [
      'Postępowanie kwalifikacyjne wszczyna się na wniosek złożony w okręgowej izbie architektów. Do wniosku o uprawnienia do projektowania dołącza się dwie wybrane prace projektowe.',
      'Wnioski składa się na 3 miesiące przed sesją egzaminacyjną.',
    ],
  },
  {
    code: 'admission-decision',
    name: 'Kwalifikacja do egzaminu',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.iarpExam,
    description: [
      'Pierwszym etapem postępowania jest ocena wykształcenia i praktyki zawodowej. Zawiadomienia o dopuszczeniu do egzaminu wysyła się na miesiąc przed egzaminem.',
    ],
  },
  {
    code: 'exam-fee',
    name: 'Opłaty za postępowanie i egzamin',
    phase: formalitiesProcessStagePhase,
    sourceUrl: sources.iarpExam,
    description: [
      'Opłaty obowiązujące od 24 lutego 2026 r. dla uprawnień w jednym zakresie: postępowanie kwalifikacyjne 1950 zł, egzamin 1950 zł, powtórna część ustna 1150 zł.',
      'Dla uprawnień w obu zakresach łącznie: postępowanie kwalifikacyjne 2930 zł, egzamin 2930 zł, powtórna część ustna 1690 zł.',
    ],
  },
  {
    code: writtenExamProcessStageCode,
    name: 'Egzamin pisemny',
    phase: examProcessStagePhase,
    sourceUrl: sources.iarpExam,
    description: [
      'Część pisemna zaczyna się o godzinie 10:00 w dniu sesji wyznaczonym przez Krajową Komisję Kwalifikacyjną IARP. Pozytywny wynik części pisemnej jest ważny przez 3 lata od dnia jego uzyskania.',
    ],
  },
  {
    code: 'oral-exam',
    name: 'Egzamin ustny',
    phase: examProcessStagePhase,
    sourceUrl: sources.mpoiaLicences,
    description: [
      'Część ustna odbywa się po części pisemnej. Przed przystąpieniem do niej okazuje się dowód wpłaty drugiej raty opłaty.',
    ],
  },
  {
    code: 'licence-decision',
    name: 'Decyzja o nadaniu uprawnień',
    phase: afterExamProcessStagePhase,
    sourceUrl: sources.iarpExam,
    description: [
      'Uprawnienia budowlane nadaje w drodze decyzji organ samorządu zawodowego architektów.',
    ],
  },
  {
    code: 'membership',
    name: 'Wpis na listę członków izby',
    phase: afterExamProcessStagePhase,
    sourceUrl: sources.poiaLicences,
    description: [
      'Ostatnim etapem jest wpis na listę członków okręgowej izby architektów. W Pomorskiej OIA RP opłata za wpis w 2026 roku wynosi 820 zł.',
    ],
  },
]

const stageId = (chamberIndex: number, stageIndex: number) =>
  catalogueId('56', chamberIndex * 100 + stageIndex + 1)

type ChecklistItemSeed = {
  readonly text: string
  readonly stageCode: string
  readonly carriesOver: boolean
}

const piibChecklist: ReadonlyArray<ChecklistItemSeed> = [
  {
    text: 'Zbierz oświadczenie osoby kierującej praktyką i zbiorcze zestawienie odbytej praktyki',
    stageCode: 'practice-documents',
    carriesOver: true,
  },
  {
    text: 'Zdobądź decyzję o uprawnieniach i zaświadczenie o przynależności do izby osoby kierującej praktyką',
    stageCode: 'practice-documents',
    carriesOver: true,
  },
  {
    text: 'Zarejestruj się w Portalu PIIB',
    stageCode: 'application',
    carriesOver: true,
  },
  {
    text: 'Wpłać na konto okręgowej izby opłatę za postępowanie kwalifikacyjne',
    stageCode: 'exam-fee',
    carriesOver: false,
  },
  {
    text: 'Złóż wniosek w okręgowej komisji kwalifikacyjnej z dowodem wpłaty',
    stageCode: 'application',
    carriesOver: false,
  },
  {
    text: 'Wpłać opłatę za egzamin',
    stageCode: 'exam-fee',
    carriesOver: false,
  },
  {
    text: 'Po wpisie do e-CRUB złóż wniosek o wpis na listę członków izby',
    stageCode: 'membership',
    carriesOver: false,
  },
]

const iarpChecklist: ReadonlyArray<ChecklistItemSeed> = [
  {
    text: 'Przygotuj oświadczenie potwierdzające odbycie praktyki zawodowej',
    stageCode: 'practice-documents',
    carriesOver: true,
  },
  {
    text: 'Przygotuj zbiorcze zestawienie odbytej praktyki',
    stageCode: 'practice-documents',
    carriesOver: true,
  },
  {
    text: 'Wybierz dwie prace projektowe do wniosku o uprawnienia do projektowania',
    stageCode: 'application',
    carriesOver: true,
  },
  {
    text: 'Wpłać opłatę za postępowanie kwalifikacyjne',
    stageCode: 'exam-fee',
    carriesOver: false,
  },
  {
    text: 'Złóż wniosek w okręgowej izbie architektów 3 miesiące przed sesją',
    stageCode: 'application',
    carriesOver: false,
  },
  {
    text: 'Przed częścią ustną przygotuj dowód wpłaty drugiej raty opłaty',
    stageCode: 'oral-exam',
    carriesOver: false,
  },
  {
    text: 'Złóż wniosek o wpis na listę członków okręgowej izby architektów',
    stageCode: 'membership',
    carriesOver: false,
  },
]

const piibApplication = stageId(1, 1)
const piibOralExam = stageId(1, 5)
const iarpApplication = stageId(2, 1)

const warsawDay = (day: string) =>
  DateTime.formatIso(
    DateTime.makeZonedUnsafe(`${day}T00:00:00`, {
      timeZone: POLAND_TIME_ZONE,
      adjustForTimeZone: true,
    }),
  )

const stageDates = [
  {
    stageId: piibApplication,
    examSessionId: piibAutumn2026,
    districtChamberId: piibDolnoslaska,
    startsOn: '2026-07-13',
    endsOn: '2026-07-28',
    isConfirmed: true,
    checkedAt,
    sourceUrl: sources.doiibApplications,
  },
  {
    stageId: piibApplication,
    examSessionId: piibAutumn2026,
    districtChamberId: piibMazowiecka,
    startsOn: '2026-08-24',
    endsOn: '2026-09-04',
    isConfirmed: true,
    checkedAt,
    sourceUrl: sources.moiibApplications,
  },
  {
    stageId: piibApplication,
    examSessionId: piibSpring2027,
    districtChamberId: piibLubelska,
    startsOn: '2027-01-01',
    endsOn: '2027-01-31',
    isConfirmed: false,
    checkedAt,
    sourceUrl: sources.loiibSession,
  },
  {
    stageId: iarpApplication,
    examSessionId: iarpAutumn2026,
    districtChamberId: null,
    startsOn: '2026-08-20',
    endsOn: null,
    isConfirmed: true,
    checkedAt,
    sourceUrl: sources.iarpExam,
  },
  {
    stageId: iarpApplication,
    examSessionId: iarpAutumn2026,
    districtChamberId: iarpMalopolska,
    startsOn: '2026-08-20',
    endsOn: null,
    isConfirmed: true,
    checkedAt,
    sourceUrl: sources.mpoiaLicences,
  },
  {
    stageId: piibOralExam,
    examSessionId: piibAutumn2026,
    districtChamberId: piibLubelska,
    startsOn: '2026-11-23',
    endsOn: '2026-12-07',
    isConfirmed: true,
    checkedAt: oralWindowsCheckedAt,
    sourceUrl: sources.loiibSession,
  },
]

const descriptionJson = (texts: ReadonlyArray<string>) =>
  Schema.decodeEffect(RichContent)({
    version: richContentVersion,
    doc: {
      type: 'doc',
      content: texts.map((text): AnyRichContentNode => paragraph(plain(text))),
    },
  }).pipe(Effect.map(content => JSON.stringify(content)))

export const seedQualificationProcess = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  for (const [chamberIndex, generalChamberId, stages] of [
    [1, piib, piibStages],
    [2, iarp, iarpStages],
  ] as const) {
    for (const [index, stage] of stages.entries()) {
      const id = stageId(chamberIndex, index)
      const description = yield* descriptionJson(stage.description)
      const sortOrder = index + 1
      yield* sql`INSERT INTO process_stages (id,general_chamber_id,code,name,description,phase,sort_order,published,source_url,checked_at)
   VALUES (${id},${generalChamberId},${stage.code},${stage.name},${description}::jsonb,${stage.phase},${sortOrder},true,${stage.sourceUrl},${checkedAt})
   ON CONFLICT (id) DO UPDATE SET code=EXCLUDED.code,name=EXCLUDED.name,description=EXCLUDED.description,phase=EXCLUDED.phase,sort_order=EXCLUDED.sort_order,published=EXCLUDED.published,source_url=EXCLUDED.source_url,checked_at=EXCLUDED.checked_at`
    }
  }

  for (const [chamberIndex, generalChamberId, stages, items] of [
    [1, piib, piibStages, piibChecklist],
    [2, iarp, iarpStages, iarpChecklist],
  ] as const) {
    for (const [index, item] of items.entries()) {
      const id = catalogueId('58', chamberIndex * 100 + index + 1)
      const stageIndex = stages.findIndex(stage => stage.code === item.stageCode)

      const stage = stages[stageIndex]

      if (stage === undefined) {
        return yield* Effect.die(`Unknown checklist stage ${item.stageCode}`)
      }

      const itemStageId = stageId(chamberIndex, stageIndex)
      const sortOrder = index + 1
      yield* sql`INSERT INTO checklist_items (id,general_chamber_id,stage_id,text,sort_order,carries_over,published,source_url,checked_at)
   VALUES (${id},${generalChamberId},${itemStageId},${item.text},${sortOrder},${item.carriesOver},true,${stage.sourceUrl},${checkedAt})
   ON CONFLICT (id) DO UPDATE SET stage_id=EXCLUDED.stage_id,text=EXCLUDED.text,sort_order=EXCLUDED.sort_order,carries_over=EXCLUDED.carries_over,published=EXCLUDED.published,source_url=EXCLUDED.source_url,checked_at=EXCLUDED.checked_at`
    }
  }

  for (const [index, date] of stageDates.entries()) {
    const id = catalogueId('57', index + 1)
    const startsAt = warsawDay(date.startsOn)
    const endsAt = date.endsOn === null ? null : warsawDay(date.endsOn)
    yield* sql`INSERT INTO process_stage_dates (id,stage_id,exam_session_id,district_chamber_id,starts_at,ends_at,is_confirmed,source_url,checked_at)
   VALUES (${id},${date.stageId},${date.examSessionId},${date.districtChamberId},${startsAt},${endsAt},${date.isConfirmed},${date.sourceUrl},${date.checkedAt})
   ON CONFLICT (id) DO UPDATE SET starts_at=EXCLUDED.starts_at,ends_at=EXCLUDED.ends_at,is_confirmed=EXCLUDED.is_confirmed,source_url=EXCLUDED.source_url,checked_at=EXCLUDED.checked_at`
  }
})
