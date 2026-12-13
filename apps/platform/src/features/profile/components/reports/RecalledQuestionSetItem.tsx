import type { RecalledQuestionSetSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import { Item, ItemContent, ItemDescription, ItemTitle } from '@inzpro/ui/components/item'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import type React from 'react'
import {
  examPartLabels,
  recalledQuestionCount,
  submissionTypeLabels,
  wordingCertaintyLabels,
  formatSubmissionText,
} from '~platform/features/submissions/utils'

import { EditorReply } from './EditorReply'
import { SubmissionItemFooter, SubmissionItemHeader } from './SubmissionItemParts'

type RecalledQuestionSetItemProps = { recalledSet: RecalledQuestionSetSubmission }

export const RecalledQuestionSetItem: React.FC<RecalledQuestionSetItemProps> = ({
  recalledSet,
}) => {
  const examDetails = [
    recalledSet.districtChamber?.name,
    recalledSet.examDate === null ? undefined : formatDate(recalledSet.examDate),
  ].filter(detail => detail !== undefined)

  return (
    <Item
      render={<li />}
      variant="background-soft"
    >
      <SubmissionItemHeader
        label={submissionTypeLabels[recalledSet.type]}
        status={recalledSet.status}
      />
      <ItemContent className="gap-3">
        <div className="flex flex-col gap-0.5">
          <ItemTitle className="line-clamp-none">
            {examPartLabels[recalledSet.examPart]}, {recalledSet.examSession.name}
          </ItemTitle>
          {examDetails.length > 0 && (
            <ItemDescription className="text-xs">
              {joinWithDivider(examDetails, ', ')}
            </ItemDescription>
          )}
        </div>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm">
          {recalledSet.items.map((item, index) => (
            <li key={index}>
              <span className="line-clamp-2">{formatSubmissionText(item.text)}</span>
              <span className="text-muted-foreground block text-xs">
                {wordingCertaintyLabels[item.wordingCertainty]}
                {item.note !== null && `, ${formatSubmissionText(item.note)}`}
              </span>
            </li>
          ))}
        </ol>
        <EditorReply reply={recalledSet.editorReply} />
      </ItemContent>
      <SubmissionItemFooter createdAt={recalledSet.createdAt}>
        {recalledQuestionCount(recalledSet.items.length)}
      </SubmissionItemFooter>
    </Item>
  )
}
