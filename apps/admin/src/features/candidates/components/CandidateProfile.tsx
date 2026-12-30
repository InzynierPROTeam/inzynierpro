import type { CandidateDetail } from '@inzpro/api-contracts/modules/candidates/responses'
import { hasPermission, workItemsHandlePermission } from '@inzpro/domain/common/permission'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
  SectionHeaderActions,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { ItemLink } from '~admin/features/work/components/ItemLink'
import { m } from '~admin/paraglide/messages.js'

import { detailRoute } from '../utils'
import { CandidateBadge } from './CandidateBadge'
import { CandidateDecisionForm } from './CandidateDecisionForm'
import { CandidateEvidence } from './CandidateEvidence'
import { HistorySection } from './HistorySection'

const workItemTarget = 'work_item'

type CandidateProfileProps = { record: NonNullable<typeof CandidateDetail.Type> }

export const CandidateProfile = ({ record }: CandidateProfileProps) => {
  const { session } = detailRoute.useRouteContext()

  return (
    <>
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['candidates.question']()}</SectionHeaderTitle>
          <SectionHeaderDescription className="wrap-anywhere">
            {joinWithDivider([
              m[`candidates.${record.kind}`](),
              m[`candidates.${record.origin}`](),
              record.label,
            ])}
          </SectionHeaderDescription>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <CandidateBadge status={record.status} />
          {hasPermission(session, workItemsHandlePermission) &&
            record.links
              .filter(link => link.targetType === workItemTarget)
              .map(link => (
                <ItemLink
                  key={link.targetId}
                  id={WorkItemId.make(link.targetId)}
                >
                  {m['candidates.work']()}
                </ItemLink>
              ))}
        </SectionHeaderActions>
      </SectionHeader>
      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <article className="leading-relaxed wrap-anywhere whitespace-pre-wrap">
            {record.question.replace(/!\[[^\]]*\]\(asset:[^)]+\)/g, '').trim()}
          </article>
          {record.images.map(image => (
            <img
              key={image.assetId}
              className="max-w-full self-start rounded-xl"
              src={image.url}
              alt={
                Array.from(record.question.matchAll(/!\[([^\]\n]*)\]\(asset:([a-f0-9-]+)\)/g)).find(
                  match => match[2] === image.assetId,
                )?.[1] ?? m['candidates.evidence']()
              }
            />
          ))}

          <CandidateEvidence metadata={record.metadata} />
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          <CandidateDecisionForm
            key={record.status}
            status={record.status}
          />
          <HistorySection />
        </div>
      </div>
    </>
  )
}
