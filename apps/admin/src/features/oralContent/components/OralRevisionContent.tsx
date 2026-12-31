import type { OralRevision } from '@inzpro/api-contracts/modules/oral-content/responses'
import { RichText } from '@inzpro/ui/components/rich-text'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { ClassificationSummary } from '~admin/features/content/components/ClassificationFields'
import { ReferenceList } from '~admin/features/content/components/ReferenceList'
import { VerificationStatus } from '~admin/features/content/components/VerificationStatus'
import { m } from '~admin/paraglide/messages.js'

import { OralAssessments } from './OralAssessments'

type OralRevisionContentProps = { revision: OralRevision }

export const OralRevisionContent: React.FC<OralRevisionContentProps> = ({ revision }) => (
  <div className="flex min-w-0 flex-col gap-5 [overflow-wrap:anywhere]">
    {revision.classification && <ClassificationSummary value={revision.classification} />}
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-muted-foreground text-xs font-medium">{m['content.body']()}</span>
      <RichText
        content={revision.body.content}
        assets={revision.body.assets}
      />
    </div>
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-muted-foreground text-xs font-medium">{m['oralContent.answer']()}</span>
      <RichText
        content={revision.answer.content}
        assets={revision.answer.assets}
      />
    </div>
    {revision.expansion && (
      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-muted-foreground text-xs font-medium">
          {m['classification.expansion']()}
        </span>
        <RichText
          content={revision.expansion.content}
          assets={revision.expansion.assets}
        />
      </div>
    )}
    {revision.references.length > 0 && (
      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-muted-foreground text-xs font-medium">
          {m['content.references']()}
        </span>
        <ReferenceList references={revision.references} />
      </div>
    )}
    {(revision.verification || revision.review) && (
      <VerificationStatus
        review={revision.review ?? null}
        verification={revision.verification}
      />
    )}
    {revision.withdrawalReason && (
      <div className="flex min-w-0 flex-col gap-2">
        <span className="text-muted-foreground text-xs font-medium">
          {m['content.withdrawReason']()}
        </span>
        {revision.withdrawalReason}
      </div>
    )}
    <OralAssessments revision={revision} />
  </div>
)

export const OralRevisionSkeleton = () => (
  <div className="flex min-w-0 flex-col gap-5">
    <div className="flex min-w-0 flex-col gap-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-6 w-full" />
    </div>
    <div className="flex min-w-0 flex-col gap-2">
      <Skeleton className="h-4 w-36" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
    <Skeleton className="h-5 w-48 max-w-full" />
  </div>
)
