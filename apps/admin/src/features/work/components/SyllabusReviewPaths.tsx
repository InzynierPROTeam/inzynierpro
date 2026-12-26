import type { SyllabusReview } from '@inzpro/api-contracts/modules/work-items/responses'
import { m } from '~admin/paraglide/messages.js'

import { SyllabusReviewPath } from './SyllabusReviewPath'

type SyllabusReviewPathsProps = {
  paths: SyllabusReview['paths']
  advisories: SyllabusReview['advisories']
}

export const SyllabusReviewPaths = ({ paths, advisories }: SyllabusReviewPathsProps) => (
  <div className="flex flex-col gap-3 text-sm wrap-anywhere">
    <h3 className="font-medium">{m['work.syllabusPaths']()}</h3>
    {paths.length === 0 ? (
      <p className="text-muted-foreground">{m['work.syllabusNoPaths']()}</p>
    ) : (
      <ul className="flex flex-col gap-3">
        {paths.map(path => (
          <SyllabusReviewPath
            key={path.pathId}
            path={path}
            advisories={advisories.filter(advisory => advisory.pathId === path.pathId)}
          />
        ))}
      </ul>
    )}
  </div>
)
