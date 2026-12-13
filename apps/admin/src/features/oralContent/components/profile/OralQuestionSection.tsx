import { CatalogueQuestionNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { DefaultErrorFallback, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'

import { OralQuestionContent } from './OralQuestionContent'
import { OralQuestionMissing } from './OralQuestionMissing'
import { OralQuestionProfileSkeleton } from './OralQuestionProfile'

export const OralQuestionSection = () => (
  <section className="app-layout-section gap-5">
    <BackLink fallback={{ to: '/content/oral-questions' }} />
    <SuspenseQueryWrapper
      fallback={<OralQuestionProfileSkeleton />}
      errorFallback={props =>
        Schema.is(CatalogueQuestionNotFound)(props.error) ? (
          <OralQuestionMissing />
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <OralQuestionContent />
    </SuspenseQueryWrapper>
  </section>
)
