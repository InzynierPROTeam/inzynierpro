import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { CandidateSource } from '~admin/features/content/components/CandidateSource'
import { newWrittenQuestionRoute } from '~admin/features/writtenContent/utils/routes'
import { m } from '~admin/paraglide/messages.js'

import { NewQuestionForm } from './NewQuestionForm'

export const NewQuestionSection = () => {
  const navigate = useNavigate()

  const openCreatedQuestion = (questionId: WrittenQuestionId) =>
    void navigate({
      to: '/content/written-questions/$questionId',
      params: { questionId },
      replace: true,
    })

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/content/written-questions' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['writtenContent.addTitle']()}</SectionHeaderTitle>
          <SectionHeaderDescription>
            {m['writtenContent.addDescription']()}
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <CandidateSource search={newWrittenQuestionRoute.useSearch()}>
        {candidate => (
          <NewQuestionForm
            onCreated={openCreatedQuestion}
            candidate={candidate}
          />
        )}
      </CandidateSource>
    </section>
  )
}
