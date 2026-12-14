import {
  type BadgeCode,
  streakBadgeThresholds,
  totalXpBadgeThresholds,
  firstOralRoundBadge,
  firstWrittenRoundBadge,
  perfectMockExamBadge,
} from '@inzpro/domain/modules/learning-xp/badge'
import { oralQuizCheckLimit } from '@inzpro/domain/modules/oral-study/oral-session-quiz'
import { formatNumber } from '@inzpro/utils/number'
import { Record } from 'effect'
import {
  BookOpen,
  BrickWall,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Layers3,
  MessageSquareText,
  RotateCcw,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const streakName = (days: number) => `Seria ${days} dni nauki`

const xpName = (total: number) => `${formatNumber(total)} cegiełek`

export const badgeNames = {
  first_written_session: 'Start z pisemnym',
  first_oral_session: 'Start z ustnym',
  first_written_review_session: 'Powrót do pytań',
  first_oral_review_session: 'Powtórka na głos',
  streak_7: streakName(streakBadgeThresholds.streak_7),
  streak_14: streakName(streakBadgeThresholds.streak_14),
  streak_30: streakName(streakBadgeThresholds.streak_30),
  streak_60: streakName(streakBadgeThresholds.streak_60),
  streak_100: streakName(streakBadgeThresholds.streak_100),
  streak_200: streakName(streakBadgeThresholds.streak_200),
  first_written_round: 'Materiał pisemny za Tobą',
  first_oral_round: 'Materiał ustny za Tobą',
  first_passed_mock_exam: 'Zdany próbny',
  xp_500: xpName(totalXpBadgeThresholds.xp_500),
  xp_1000: xpName(totalXpBadgeThresholds.xp_1000),
  xp_2000: xpName(totalXpBadgeThresholds.xp_2000),
  xp_5000: xpName(totalXpBadgeThresholds.xp_5000),
  xp_10000: xpName(totalXpBadgeThresholds.xp_10000),
  first_daily_plan: 'Pierwszy wykonany plan',
  five_passed_mock_exams: 'Wynik potwierdzony',
  first_completed_oral_quiz: 'Wiedza utrwalona',
  perfect_oral_quiz: 'Pewna odpowiedź',
  written_exam_feedback: 'Po egzaminie pisemnym',
  oral_exam_feedback: 'Po egzaminie ustnym',
  first_completed_topic: 'Pierwszy dział za Tobą',
  unpaused_mock_exam_pass: 'Pod presją czasu',
  perfect_mock_exam: 'Bezbłędny egzamin',
  perfect_written_session: 'Bezbłędna sesja',
} satisfies Record<BadgeCode, string>

export const badgeGroups = [
  {
    title: 'Seria dni nauki',
    description: 'Dzień liczy się do serii po co najmniej 5 odpowiedziach.',
    codes: Record.keys(streakBadgeThresholds),
  },
  {
    title: 'Nauka pisemna',
    codes: [
      'first_written_session',
      'first_written_review_session',
      'first_written_round',
      'first_passed_mock_exam',
      'first_completed_topic',
      'perfect_written_session',
      'five_passed_mock_exams',
      'unpaused_mock_exam_pass',
      'perfect_mock_exam',
    ],
  },
  {
    title: 'Nauka ustna',
    codes: [
      'first_oral_session',
      'first_oral_review_session',
      'first_oral_round',
      'first_completed_oral_quiz',
      'perfect_oral_quiz',
    ],
  },
  {
    title: 'Plan nauki',
    codes: ['first_daily_plan'],
  },
  {
    title: 'Ankiety po egzaminie',
    codes: ['written_exam_feedback', 'oral_exam_feedback'],
  },
  {
    title: 'Ogólne',
    codes: ['xp_500', 'xp_1000', 'xp_2000', 'xp_5000', 'xp_10000'],
  },
] as const satisfies ReadonlyArray<{
  title: string
  description?: string
  codes: ReadonlyArray<BadgeCode>
}>

type StreakBadge = keyof typeof streakBadgeThresholds

export const isStreakBadge = (code: BadgeCode): code is StreakBadge =>
  Object.hasOwn(streakBadgeThresholds, code)

const isXpBadge = (code: BadgeCode): code is keyof typeof totalXpBadgeThresholds =>
  Object.hasOwn(totalXpBadgeThresholds, code)

export const celebratesBadge = (code: BadgeCode) =>
  isStreakBadge(code) ||
  code === firstWrittenRoundBadge ||
  code === firstOralRoundBadge ||
  code === perfectMockExamBadge

type BadgeDesign = {
  icon: LucideIcon
  tone: 'amber' | 'orange' | 'rose' | 'violet' | 'blue' | 'teal'
  number?: number
  description: string
}

const streakTones = {
  streak_7: 'amber',
  streak_14: 'orange',
  streak_30: 'rose',
  streak_60: 'violet',
  streak_100: 'blue',
  streak_200: 'teal',
} satisfies Record<StreakBadge, BadgeDesign['tone']>

const studyDesigns = {
  first_written_session: {
    icon: BookOpen,
    tone: 'blue',
    description: 'Zakończ sesję nauki pisemnej po udzieleniu co najmniej jednej odpowiedzi.',
  },
  first_oral_session: {
    icon: MessageSquareText,
    tone: 'violet',
    description: 'Zakończ sesję nauki ustnej po zapisaniu co najmniej jednej samooceny.',
  },
  first_written_review_session: {
    icon: RotateCcw,
    tone: 'blue',
    description: 'Zakończ sesję powtórek pisemnych po udzieleniu co najmniej jednej odpowiedzi.',
  },
  first_oral_review_session: {
    icon: RotateCcw,
    tone: 'violet',
    description: 'Zakończ sesję powtórek ustnych po przećwiczeniu co najmniej jednego pytania.',
  },
  first_written_round: {
    icon: Layers3,
    tone: 'blue',
    description: 'Przejdź cały materiał do egzaminu pisemnego na jednej ścieżce nauki.',
  },
  first_oral_round: {
    icon: GraduationCap,
    tone: 'violet',
    description: 'Przejdź cały materiał do egzaminu ustnego na jednej ścieżce nauki.',
  },
  first_passed_mock_exam: {
    icon: ClipboardCheck,
    tone: 'amber',
    description: 'Zdaj pełny egzamin próbny.',
  },
  first_daily_plan: {
    icon: ClipboardCheck,
    tone: 'teal',
    description: 'Wykonaj dzienny plan nauki.',
  },
  five_passed_mock_exams: {
    icon: ClipboardCheck,
    tone: 'amber',
    description: 'Zdaj 5 pełnych egzaminów próbnych na jednej ścieżce.',
  },
  first_completed_oral_quiz: {
    icon: MessageSquareText,
    tone: 'violet',
    description: 'Ukończ swój pierwszy mini-quiz po sesji ustnej.',
  },
  perfect_oral_quiz: {
    icon: GraduationCap,
    tone: 'violet',
    description: `Odpowiedz poprawnie na wszystkie pytania mini-quizu ustnego liczącego co najmniej ${oralQuizCheckLimit} pytań.`,
  },
  written_exam_feedback: {
    icon: BookOpen,
    tone: 'blue',
    description: 'Wypełnij ankietę po egzaminie pisemnym.',
  },
  oral_exam_feedback: {
    icon: MessageSquareText,
    tone: 'violet',
    description: 'Wypełnij ankietę po egzaminie ustnym.',
  },
  first_completed_topic: {
    icon: Layers3,
    tone: 'blue',
    description: 'Przejdź wszystkie pytania z jednego działu nauki pisemnej.',
  },
  unpaused_mock_exam_pass: {
    icon: ClipboardCheck,
    tone: 'orange',
    description: 'Zdaj pełny egzamin próbny bez pauzy, w limicie czasu.',
  },
  perfect_mock_exam: {
    icon: GraduationCap,
    tone: 'amber',
    description: 'Zdobądź 100% w pełnym egzaminie próbnym.',
  },
  perfect_written_session: {
    icon: BookOpen,
    tone: 'blue',
    description:
      'Ukończ sesję nauki pisemnej liczącą co najmniej 10 pytań. Odpowiedz na wszystkie poprawnie i bez podpowiedzi.',
  },
} satisfies Record<
  Exclude<BadgeCode, StreakBadge | keyof typeof totalXpBadgeThresholds>,
  BadgeDesign
>

export const badgeDesignOf = (code: BadgeCode): BadgeDesign => {
  if (isStreakBadge(code)) {
    const days = streakBadgeThresholds[code]

    return {
      icon: Flame,
      tone: streakTones[code],
      number: days,
      description: `Zalicz ${days} dni w jednej serii.`,
    }
  }

  if (isXpBadge(code)) {
    const total = totalXpBadgeThresholds[code]

    return {
      icon: BrickWall,
      tone: 'amber',
      number: total,
      description: `Zbierz łącznie ${xpName(total)} na koncie.`,
    }
  }

  return studyDesigns[code]
}
