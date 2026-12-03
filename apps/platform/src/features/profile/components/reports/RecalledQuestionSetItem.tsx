import type { RecalledQuestionSetSubmission } from '@inzpro/api-contracts/modules/submissions/responses'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { formatDate } from '@inzpro/utils/date'
import type React from 'react'
import {
  examPartLabels,
  submissionTypeLabels,
  wordingCertaintyLabels,
} from '~platform/features/submissions/utils'

import { EditorReply } from './EditorReply'
import { SubmissionStatusBadge } from './SubmissionStatusBadge'

type RecalledQuestionSetItemProps = { recalledSet: RecalledQuestionSetSubmission }

export const RecalledQuestionSetItem: React.FC<RecalledQuestionSetItemProps> = ({
  recalledSet,
}) => (
  <Item
    render={<li />}
    variant="outline"
  >
    <ItemHeader>
      <ItemTitle>{submissionTypeLabels[recalledSet.type]}</ItemTitle>
      <SubmissionStatusBadge status={recalledSet.status} />
    </ItemHeader>
    <ItemContent>
      <ItemDescription>
        {[
          examPartLabels[recalledSet.examPart],
          recalledSet.examSession.name,
          recalledSet.districtChamber?.name,
          recalledSet.examDate === null ? undefined : formatDate(recalledSet.examDate),
        ]
          .filter(part => part !== undefined)
          .join(' • ')}
      </ItemDescription>
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
        {recalledSet.items.map((item, index) => (
          <li key={index}>
            <span className="line-clamp-2">{item.text}</span>
            <span className="text-muted-foreground block text-xs">
              {wordingCertaintyLabels[item.wordingCertainty]}
              {item.note !== null && ` • ${item.note}`}
            </span>
          </li>
        ))}
      </ol>
      <EditorReply reply={recalledSet.editorReply} />
    </ItemContent>
    <ItemFooter className="text-muted-foreground text-xs">
      <span>Liczba pytań: {recalledSet.items.length}</span>
      <time dateTime={recalledSet.createdAt}>{formatDate(recalledSet.createdAt)}</time>
    </ItemFooter>
  </Item>
)
