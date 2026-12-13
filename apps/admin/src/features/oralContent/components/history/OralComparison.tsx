import { SideBySide } from '~admin/features/content/components/SideBySide'
import { m } from '~admin/paraglide/messages.js'

import { oralQuestionRoute } from '../../utils/routes'
import { OralComparisonSide } from './OralComparisonSide'

export const OralComparison = () => {
  const { left, right } = oralQuestionRoute.useSearch()

  if (!left && !right) {
    return null
  }

  return (
    <SideBySide
      first={
        <OralComparisonSide
          title={m['oralContent.compareFirst']()}
          revisionId={left}
        />
      }
      second={
        <OralComparisonSide
          title={m['oralContent.compareSecond']()}
          revisionId={right}
        />
      }
    />
  )
}
