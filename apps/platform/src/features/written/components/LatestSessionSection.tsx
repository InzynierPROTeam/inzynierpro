import { Card, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import { FileCheck, NotebookPen, Repeat, Star } from 'lucide-react'
import type React from 'react'
import { FavoritesLinkTileContent } from '~platform/features/favorites/components/FavoritesLinkTileContent'
import { LatestSessionContent } from '~platform/features/learningSession/components/LatestSessionContent'
import { MockExamTileContent } from '~platform/features/mockExam/components/MockExamTileContent'
import { QuestionNotesLinkTileContent } from '~platform/features/questionNotes/components/QuestionNotesLinkTileContent'
import { ReviewTileContent } from '~platform/features/reviews/components/ReviewTileContent'

type SectionCardHeaderProps = {
  icon: React.ReactNode
  title: string
  inverted?: boolean
}

const SectionCardHeader: React.FC<SectionCardHeaderProps> = ({ icon, title, inverted }) => (
  <CardHeader className="flex items-center gap-2.5">
    <IconWrapper
      size="sm"
      variant={inverted === true ? 'primary-foreground-soft' : 'muted'}
    >
      {icon}
    </IconWrapper>
    <CardTitle className="font-semibold">
      <h2>{title}</h2>
    </CardTitle>
  </CardHeader>
)

export const LatestSessionSection = () => (
  <section
    aria-label="Kontynuuj naukę"
    className="app-layout-section @container"
  >
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-5 gap-6">
        <Card className="col-span-3 @max-3xl:col-span-full">
          <CardHeader>
            <CardTitle>
              <h2>Kontynuuj naukę</h2>
            </CardTitle>
          </CardHeader>
          <LatestSessionContent />
        </Card>
        <Card
          role="region"
          aria-label="Egzamin próbny"
          background="gradient-brand-blue-light"
          className="col-span-2 @max-3xl:col-span-full"
        >
          <SectionCardHeader
            icon={<FileCheck />}
            title="Egzamin próbny"
            inverted
          />
          <MockExamTileContent />
        </Card>
      </div>
      <div className="grid grid-cols-12 gap-6">
        <Card
          role="region"
          aria-label="Powtórka"
          size="sm"
          background="background-soft"
          className="col-span-4 @max-2xl:col-span-full"
        >
          <SectionCardHeader
            icon={<Repeat />}
            title="Powtórka"
          />
          <ReviewTileContent />
        </Card>
        <Card
          role="region"
          aria-label="Ulubione pytania"
          size="sm"
          background="background-soft"
          className="col-span-4 @max-2xl:col-span-full"
        >
          <SectionCardHeader
            icon={<Star />}
            title="Ulubione pytania"
          />
          <FavoritesLinkTileContent />
        </Card>
        <Card
          role="region"
          aria-label="Notatki"
          size="sm"
          background="background-soft"
          className="col-span-4 @max-2xl:col-span-full"
        >
          <SectionCardHeader
            icon={<NotebookPen />}
            title="Notatki"
          />
          <QuestionNotesLinkTileContent />
        </Card>
      </div>
    </div>
  </section>
)
