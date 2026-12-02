import type { StageDate } from '@inzpro/api-contracts/modules/qualification-process/responses'
import {
  afterExamProcessStagePhase,
  examProcessStagePhase,
  formalitiesProcessStagePhase,
  type ProcessStagePhase,
  districtStageDateScope,
  examSessionStageDateScope,
  personalStageDateScope,
  sharedStageDateScope,
  type StageDateScope,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { formatDate } from '@inzpro/utils/date'
import { getRouteApi } from '@tanstack/react-router'

export const processGuideRouteApi = getRouteApi('/(app)/_authenticated/_onboarded/przewodnik')

export const processStagePhaseLabels: Record<ProcessStagePhase, string> = {
  [formalitiesProcessStagePhase]: 'Formalności',
  [examProcessStagePhase]: 'Egzamin',
  [afterExamProcessStagePhase]: 'Po egzaminie',
}

export const stageDateScopeLabels: Record<StageDateScope, string> = {
  [examSessionStageDateScope]: 'Termin sesji egzaminacyjnej',
  [sharedStageDateScope]: 'Termin wspólny dla wszystkich izb',
  [districtStageDateScope]: 'Termin Twojej izby okręgowej',
  [personalStageDateScope]: 'Twój termin',
}

export const formatStageDate = (date: Pick<StageDate, 'startsAt' | 'endsAt' | 'isConfirmed'>) => {
  const days =
    date.endsAt === null
      ? formatDate(date.startsAt)
      : `${formatDate(date.startsAt)} – ${formatDate(date.endsAt)}`

  return date.isConfirmed ? days : `~ ${days}`
}
