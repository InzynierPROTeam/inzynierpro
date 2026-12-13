import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import { m } from '~admin/paraglide/messages.js'

type OralAssessmentsProps = { revision: OralRevision }

export const OralAssessments: React.FC<OralAssessmentsProps> = ({
  revision: { hardCount, mediumCount, easyCount },
}) =>
  hardCount + mediumCount + easyCount > 0 && (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-muted-foreground text-xs font-medium">
        {m['oralContent.assessments']()}
      </span>
      <ul className="flex flex-wrap gap-3 text-sm">
        <li>{m['oralContent.hard']({ count: hardCount })}</li>
        <li>{m['oralContent.medium']({ count: mediumCount })}</li>
        <li>{m['oralContent.easy']({ count: easyCount })}</li>
      </ul>
    </div>
  )
