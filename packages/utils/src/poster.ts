import { appName, DOMAIN } from '@inzpro/config/app'
import type { Percent } from '@inzpro/domain/common/percent'
import {
  finishedAttempt,
  type MockExamAttemptStatus,
} from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import type { StreakLength } from '@inzpro/domain/modules/streak/streak'
import { Array as Arr, Effect, Option, Random } from 'effect'

import { joinWithDivider } from './string.js'

export const MAIN_PAGE_URL = `www.${DOMAIN}`

export const SHARE_POSTER_WIDTH = 1080
export const SHARE_POSTER_HEIGHT = 1350
export const SHARE_POSTER_LOGO_SIZE = 90

export const SHARE_POSTER_FILENAMES = {
  streak: 'inzynierpro-streak.png',
  examResult: 'inzynierpro-wynik-egzaminu.png',
} as const

export const POSTER_MAIN_HASHTAG = 'Uprawnienia Budowlane'
export const POSTER_FOOTER_TITLE = `Zdobądź uprawnienia budowlane z ${appName}`

export const toPosterHashtag = (text: string) => `#${text} `

export const getPosterHashtags = (examSessionName?: string) =>
  examSessionName === undefined ? [POSTER_MAIN_HASHTAG] : [POSTER_MAIN_HASHTAG, examSessionName]

export const sharePosterDialogCopy = {
  streak: {
    triggerLabel: 'Udostępnij',
    title: 'Pokaż swoją serię',
    description: 'Wrzuć serię na relację albo podeślij znajomym. ',
    emphasis: 'Oznacz InżynierPRO, żebyśmy mogli podać Twój post dalej.',
  },
  examResult: {
    triggerLabel: 'Udostępnij wynik',
    title: 'Pokaż wynik',
    description: 'Wrzuć wynik na relację albo wyślij znajomym. ',
    emphasis: 'Oznacz InżynierPRO, żebyśmy mogli podać Twój post dalej.',
  },
} as const

const pickRandom = (lines: ReadonlyArray<string>) =>
  Arr.getUnsafe(lines, Effect.runSync(Random.nextIntBetween(0, lines.length, { halfOpen: true })))

type StreakBand =
  | 'zero'
  | 'one'
  | 'two-to-three'
  | 'four-to-seven'
  | 'eight-to-fourteen'
  | 'fifteen-to-thirty'
  | 'thirty-one-plus'

const getStreakBand = (streak: number): StreakBand => {
  if (streak <= 0) {
    return 'zero'
  }

  if (streak === 1) {
    return 'one'
  }

  if (streak <= 3) {
    return 'two-to-three'
  }

  if (streak <= 7) {
    return 'four-to-seven'
  }

  if (streak <= 14) {
    return 'eight-to-fourteen'
  }

  if (streak <= 30) {
    return 'fifteen-to-thirty'
  }

  return 'thirty-one-plus'
}

const streakSubtitles = {
  zero: 'Dzisiaj zaczynam',
  one: 'Dzień z rzędu',
  'two-to-three': 'Dni z rzędu',
  'four-to-seven': 'Dni z rzędu',
  'eight-to-fourteen': 'Dni z rzędu',
  'fifteen-to-thirty': 'Dni z rzędu',
  'thirty-one-plus': 'Dni z rzędu',
} satisfies Record<StreakBand, string>

const streakDescriptions = {
  zero: [
    'Na razie streak mam w odkładaniu.',
    'Od jutra. Żartuję, ten tekst już nie działa.',
    'Na razie przygotowuję się do przygotowań.',
    'Mam już apkę. Liczy się? Nie? Okej.',
    'Przerwa od nauki trochę się rozkręciła.',
    'Jeszcze tylko ogarnę biurko. Żartuję.',
    'Nowa era. Oby nie jednodniowa.',
    'To zdjęcie „przed”.',
  ],
  one: [
    'Jeden dzień i już potrzebuję publiczności.',
    'Proszę bez pytań o dzień drugi.',
    'Nowa osobowość. Na razie wersja próbna.',
    'Chwalcie, zanim mi przejdzie.',
    'Już się zachowuję, jakby to był setny dzień.',
    'Dobra, gdzie moje uprawnienia?',
    'Na dziś wystarczy tego rozwoju osobistego.',
    'Jeszcze chwila i zacznę dawać rady.',
  ],
  'two-to-three': [
    'To nie jednorazowy zryw. To już kilkurazowy.',
    'Zaczyna być niezręcznie wracać do „od jutra”.',
    'Moja faza na naukę dostała drugi sezon.',
    'Sprawdzam licznik, jakby miał sam urosnąć.',
    'Powoli kończą mi się wiarygodne wymówki.',
    'Znowu ja. Też jestem w szoku.',
    'Coraz trudniej udawać, że nie mam tej apki.',
    'To już nie zwiastun. Wyszły kolejne odcinki.',
  ],
  'four-to-seven': [
    'Mój najstabilniejszy kontakt ostatnio: ta apka.',
    '„Nie mam czasu” jest ostatnio dziwnie cicho.',
    'Nie przerywam. Za dużo osób już widziało screena.',
    'Nie ghostuję. Uczę się.',
    'Otwieram apkę częściej niż wiadomości.',
    'Przychodzę pilnować licznika. Przy okazji się uczę.',
    'Nie mogę wyjść, mam plany. Pierwszy raz to prawda.',
    'Nie pytajcie, co u mnie. Macie licznik.',
  ],
  'eight-to-fourteen': [
    'To nie ja mam apkę. To apka ma mnie.',
    'Znamy się z apką na tyle, że cisza nie krępuje.',
    'Już nawet nie udaję, że wchodzę przypadkiem.',
    'Mój telefon odkrywa zastosowania poza przewijaniem.',
    'Chyba przypadkiem dołączam do ludzi systematycznych.',
    'Nie mam już wymówki. Mam historię aktywności.',
    'Powoli rozumiem ludzi, którzy mają rutynę. Niepokojące.',
    'Apka widuje mnie częściej niż moi znajomi.',
  ],
  'fifteen-to-thirty': [
    'Ta seria jest już częścią mojej osobowości.',
    'Ta seria trwa dłużej niż moja faza na bieganie.',
    'W razie pytań: poza tą apką też istnieję.',
    'Jeszcze trochę i zacznę się przedstawiać liczbą dni.',
    'Ktoś pyta, co u mnie. Pokazuję statystyki.',
    'Nie mam nowych plotek. Mam za to postępy.',
    'Znajomi myślą, że kogoś mam. Mam egzamin.',
    'Proszę nie mylić tej serii z ogarniętym życiem.',
  ],
  'thirty-one-plus': [
    'Ta seria mogłaby już dopłacać do czynszu.',
    'Apka powinna już pytać „to co zawsze?”.',
    'Rozważam wpisanie tej serii do CV.',
    'To już dłużej niż moje postanowienia noworoczne.',
    'Jeśli zniknę, szukajcie w aktach prawnych.',
    'Pytania rozpoznaję szybciej niż ludzi z pracy.',
    'Prawo budowlane ma mnie w bliskich znajomych.',
    'To konto prowadzi teraz ktoś systematyczny. Podobno ja.',
  ],
} satisfies Record<StreakBand, ReadonlyArray<string>>

export type StreakPosterContent = {
  subtitle: string
  description: string
}

export const getStreakPosterContent = ({
  streak,
}: {
  streak: StreakLength
}): StreakPosterContent => {
  const band = getStreakBand(streak)

  return {
    subtitle: streakSubtitles[band],
    description: pickRandom(streakDescriptions[band]),
  }
}

const passedDescriptions = [
  'Próbny egzamin, prawdziwe ego.',
  'Nie będę się chwalić. Tylko wrzucę wszędzie.',
  'Proszę zapamiętać mnie z tego podejścia.',
  'Zaraz zacznę mówić, że to było łatwe.',
  'Niestety dla hejterów, coś tam umiem.',
  'Nauka działa. Też mnie to zaskoczyło.',
  'Wrzucam, zanim trafi się trudniejszy zestaw.',
  '#NoFilter, naprawdę tyle zrobiłem.',
  'Jak komisja pyta, to zawsze tak mam.',
  'Przyjmuję gratulacje i coś słodkiego.',
  'Tak wygląda moje „nic nie umiem”.',
  'Proszę klaskać, nie przewijać.',
  'Dajcie trudniejsze. Nie, czekajcie.',
  'W razie pytań: tak, samodzielnie.',
  'Nie pytajcie, które to podejście.',
  'Gdzie jest przycisk „tak samo na egzaminie”?',
  'Punkty do aury przyznaję sobie samodzielnie.',
  'Kebab za ten wynik liczy się jako pomoc naukowa.',
  'Proszę teraz nie zadawać pytań spoza tego zestawu.',
  'Możecie już pytać o naukę przy całej rodzinie.',
]

const failedDescriptions = [
  'Dobrze, że to próbny. Podkreślam: próbny.',
  'Moja pewność siebie nie zapoznała się z materiałem.',
  'Nie zgadzam się, ale nie umiem uzasadnić.',
  'W mojej głowie to wyglądało inaczej.',
  'Znam odpowiedzi. Tylko pytania jakieś inne.',
  'Okej, czyli trzeba też czytać pytania.',
  'Intuicja właśnie straciła stanowisko doradcy.',
  'Odpowiedzi autorskie. Klucz nie docenił.',
  'Test osobowości poszedłby mi lepiej.',
  'Wnoszę o punkty za pewność przy złych odpowiedziach.',
  'Ten wynik ma zostać między nami i internetem.',
  'Dzisiaj aplikacja miała rację. Nieprzyjemne.',
  'Nie usuwam. To będzie screen „przed”.',
  '„Brzmi logicznie” to jednak nie podstawa prawna.',
  'Klikanie z przekonaniem nie daje dodatkowych punktów.',
  'Akty prawne nie przyjęły mojej interpretacji.',
  'No i po co było sprawdzać, ile umiem.',
  'Nie wiem, czy wrzucać. Dobra, już poszło.',
  'Na swoją obronę mam tylko „wydawało mi się”.',
  'Moja ulubiona odpowiedź nie była tą poprawną.',
]

const incompleteDescriptions = [
  'Procenty są. Werdykt wziął wolne.',
  'Jedno pytanie wycofali, więc oceniam się sam.',
  'Wynik bez oceny. Czyli same pozytywy.',
  'Zestaw się zmienił, wiedza została.',
]

type ExamResultAttempt = {
  status: MockExamAttemptStatus
  result: {
    correct: number
    incorrect: number
    percent: Percent
    passed: boolean | null
  } | null
}

type ExamResultPath = {
  specialization: { name: string }
  qualificationKind: { name: string }
  qualificationScope: { name: string }
}

export type ExamResultPosterContent = {
  result: Option.Option<string>
  percentage: string
  correctAnswers: number
  totalQuestions: number
  pathName: string
  pathDetails: string
  description: string
}

const describeExamResult = (passed: boolean | null) => {
  if (passed === null) {
    return { result: Option.none(), descriptions: incompleteDescriptions }
  }

  return passed
    ? { result: Option.some('Pozytywny'), descriptions: passedDescriptions }
    : { result: Option.some('Negatywny'), descriptions: failedDescriptions }
}

export const getExamResultPosterContent = (
  attempt: ExamResultAttempt,
  path: ExamResultPath,
): Option.Option<ExamResultPosterContent> =>
  Option.fromNullishOr(attempt.status === finishedAttempt ? attempt.result : null).pipe(
    Option.map(result => {
      const { result: verdict, descriptions } = describeExamResult(result.passed)

      return {
        result: verdict,
        percentage: `${result.percent}%`,
        correctAnswers: result.correct,
        totalQuestions: result.correct + result.incorrect,
        pathName: path.specialization.name,
        pathDetails: joinWithDivider([path.qualificationKind.name, path.qualificationScope.name]),
        description: pickRandom(descriptions),
      }
    }),
  )
