import type { ProcessStagePhase } from '@inzpro/domain/modules/qualification-process/process-stage'
import { m } from '~admin/paraglide/messages.js'

const labels = {
  formalities: m['process.phaseFormalities'],
  exam: m['process.phaseExam'],
  'after-exam': m['process.phaseAfterExam'],
}

export const stagePhaseLabel = (phase: ProcessStagePhase) => labels[phase]()
