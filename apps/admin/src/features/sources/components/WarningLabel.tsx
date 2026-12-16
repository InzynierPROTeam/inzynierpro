import type { EditionTree } from '@inzpro/api-contracts/modules/learning-content/responses'
import {
  articleCountMismatch,
  amendmentUnresolved,
  emptyUnit,
  numberingGap,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { m } from '~admin/paraglide/messages.js'

import { sectionLabel } from '../utils'

const warningText = {
  [numberingGap]: m['sources.eliNumberingGap'],
  [emptyUnit]: m['sources.eliEmptyUnit'],
  [articleCountMismatch]: m['sources.eliArticleCountMismatch'],
}

const warningReason = {
  baseHtmlUnavailable: m['sources.eliBaseHtmlUnavailable'],
  stateDateBeforeBase: m['sources.eliStateDateBeforeBase'],
  uncertainEffectiveDate: m['sources.eliUncertainEffectiveDate'],
  amendmentBeforeBase: m['sources.eliAmendmentBeforeBase'],
  articleUnidentified: m['sources.eliArticleUnidentified'],
  articleUnavailable: m['sources.eliArticleUnavailable'],
}

type WarningLabelProps = {
  warning: Omit<(typeof EditionTree.Type)['warnings'][number], 'buildId' | 'index'>
}

export const WarningLabel = ({
  warning: { kind, reason, address, instruction },
}: WarningLabelProps) => (
  <>
    {kind === amendmentUnresolved
      ? [
          reason === undefined ? m['sources.eliAmendmentUnresolved']() : warningReason[reason](),
          address === null ? null : sectionLabel(address),
          instruction,
        ]
          .filter(Boolean)
          .join(' ')
      : warningText[kind]({
          address: address === null ? '' : sectionLabel(address),
        })}
  </>
)
