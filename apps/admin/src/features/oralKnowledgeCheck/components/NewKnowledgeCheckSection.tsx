import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { DefaultErrorFallback, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { OralQuestionMissing } from '~admin/features/content/components/OralQuestionMissing'
import { m } from '~admin/paraglide/messages.js'

import { newKnowledgeCheckRoute } from '../utils/routes'
import {
  NewKnowledgeCheckContent,
  NewKnowledgeCheckContentSkeleton,
} from './NewKnowledgeCheckContent'

export const NewKnowledgeCheckSection = () => {
  const params = newKnowledgeCheckRoute.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/content/oral-questions/$questionId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>
            {m['knowledgeCheckContent.add']()}
          </SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <SuspenseQueryWrapper
        fallback={<NewKnowledgeCheckContentSkeleton />}
        errorFallback={props =>
          Schema.is(CatalogueQuestionNotFound)(props.error) ? (
            <OralQuestionMissing />
          ) : (
            <DefaultErrorFallback {...props} />
          )
        }
      >
        <NewKnowledgeCheckContent />
      </SuspenseQueryWrapper>
    </section>
  )
}
