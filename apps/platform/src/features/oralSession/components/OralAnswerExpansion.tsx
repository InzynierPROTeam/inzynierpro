import type { ResolvedRichContent } from '@inzpro/api-contracts/modules/learning-content/responses'
import { RichText } from '@inzpro/ui/components/rich-text'

import { oralStudyLabels } from '../utils'

type OralAnswerExpansionProps = { expansion: ResolvedRichContent }

export const OralAnswerExpansion = ({ expansion }: OralAnswerExpansionProps) => (
  <details className="mt-4 border-t pt-4">
    <summary className="cursor-pointer font-medium">{oralStudyLabels().expansion}</summary>
    <div className="pt-3">
      <RichText
        content={expansion.content}
        assets={expansion.assets}
      />
    </div>
  </details>
)
