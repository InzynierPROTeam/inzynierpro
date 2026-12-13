import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { NewQuestionForm } from './NewQuestionForm'

export const NewQuestionSection = () => {
  const navigate = useNavigate()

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
      <NewQuestionForm
        onCreated={questionId =>
          void navigate({
            to: '/content/written-questions/$questionId',
            params: { questionId },
            replace: true,
          })
        }
      />
    </section>
  )
}
