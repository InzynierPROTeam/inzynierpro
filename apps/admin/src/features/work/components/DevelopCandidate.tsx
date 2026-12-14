import type { WorkRecall } from '@inzpro/api-contracts/modules/work-items/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  RecalledQuestionSetId,
  RecalledQuestionPosition,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'

type DevelopCandidateProps = { recall: WorkRecall }

export const DevelopCandidate = ({ recall }: DevelopCandidateProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const { id } = detailRoute.useParams()
  const sourcePage = detailRoute.useSearch({ select: search => search.sourcePage })

  if (!hasPermission(session, contentEditPermission)) {
    return null
  }

  const search = {
    recall: {
      itemId: id,
      sourceId: RecalledQuestionSetId.make(recall.sourceId),
      position: RecalledQuestionPosition.make(recall.position),
    },
    sourcePage,
  }

  return (
    <div className="flex flex-col gap-2">
      <strong className="text-sm">{m['work.develop']()}</strong>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          render={
            <Link
              to="/content/written-questions/add"
              search={search}
            />
          }
        >
          {m['work.written_question']()}
        </Button>
        <Button
          variant="outline"
          render={
            <Link
              to="/content/oral-questions/add"
              search={search}
            />
          }
        >
          {m['work.oral_question']()}
        </Button>
      </div>
    </div>
  )
}
