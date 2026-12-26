import { Option } from 'effect'

import type { RecordedWarning } from '../domain/editions/BuildWarningRules.js'
import type { EliAmendmentChange, EliBuildWarning } from '../domain/EliBuildModel.js'

export const toChangeResponse = ({ instruction, ...change }: EliAmendmentChange) => ({
  ...change,
  ...Option.match(instruction, { onNone: () => ({}), onSome: text => ({ instruction: text }) }),
})

export const toWarningResponse = ({
  kind,
  reason,
  instruction,
  address,
}: typeof EliBuildWarning.Type) => ({
  kind,
  address: Option.getOrNull(address),
  ...(reason !== undefined && { reason }),
  ...(instruction !== undefined && { instruction }),
})

export const toEditionWarningResponse = (warning: RecordedWarning) => ({
  ...toWarningResponse(warning),
  buildId: warning.buildId,
  index: warning.index,
})
