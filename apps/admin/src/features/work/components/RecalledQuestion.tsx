import type { WorkRecall } from '@inzpro/api-contracts/modules/work-items/responses'
import { assessmentCandidate } from '@inzpro/domain/modules/work-items/work-item'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'

import { label } from '../utils'
import { AssessmentControls } from './AssessmentControls'
import { PrivateText } from './PrivateText'

type RecalledQuestionProps = { recall: WorkRecall; locked: boolean; children: React.ReactNode }

export const RecalledQuestion: React.FC<RecalledQuestionProps> = ({ recall, locked, children }) => (
  <div className="flex flex-col gap-3 border-t pt-4">
    <strong>
      {recall.position}. {label(recall.wordingCertainty)}
    </strong>
    <PrivateText
      sourceId={recall.sourceId}
      field="text"
      value={recall.text}
      position={recall.position}
      locked={locked}
    />
    <PrivateText
      sourceId={recall.sourceId}
      field="note"
      value={recall.note}
      position={recall.position}
      locked={locked}
    />
    {recall.assessment && (
      <p>
        {joinWithDivider([m['work.assessment'](), label(recall.assessment)], ' · ')}{' '}
        {recall.questionId}
      </p>
    )}
    {!locked && <AssessmentControls recall={recall} />}
    {recall.assessment === assessmentCandidate && children}
  </div>
)
