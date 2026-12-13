import type { WorkSourceDetails } from '@inzpro/api-contracts/modules/work-items/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'
import { QuestionPreview } from './QuestionPreview'

type RevisionProps = { source: WorkSourceDetails }

export const Revision: React.FC<RevisionProps> = ({ source }) => {
  const params = detailRoute.useParams()

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Link
        className="text-muted-foreground w-fit text-xs underline underline-offset-4"
        to="/work/$id"
        params={params}
        search={previous => ({
          ...previous,
          targetPage: undefined,
          targetId: source.questionId ?? undefined,
        })}
        hash="work-targets"
      >
        {joinWithDivider(
          [
            m['work.revision'](),
            source.current ? m['work.current']() : m['work.old'](),
            source.revisionId,
          ],
          ' · ',
        )}
      </Link>
      {(source.questionText || source.oralBody) && (
        <QuestionPreview
          oralBody={source.oralBody}
          questionText={source.questionText}
          answers={source.answers}
          solution={source.solution}
        />
      )}
    </div>
  )
}
